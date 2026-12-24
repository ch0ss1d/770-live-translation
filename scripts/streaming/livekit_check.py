"""Compare just two pinned STT models on the four verified 770 pilot clips.

Runs only with --free-build after checking the project plan. Use a dedicated
LiveKit Build project with a hard cap. No automatic fallback or model retries.
Outputs timings and predefined marker hits. No transcripts in logs or artifacts.
"""
import asyncio
import datetime
import json
import os
from pathlib import Path
import sys
from urllib.parse import urlencode

from compare import CLOCK, FixedOrigin, inputs
from live_1x import MODELS, blocks, replay
from markers import norm, has, CHECK

HOST = "wss://agent-gateway.livekit.cloud/v1/stt?"
TYPES = {"interim_transcript", "preflight_transcript", "final_transcript"}


def bearer():
    from livekit import api
    grant = api.access_token.InferenceGrants(perform=True)
    return (api.AccessToken(os.environ["LIVEKIT_API_KEY"], os.environ["LIVEKIT_API_SECRET"])
            .with_identity("speech-evaluation").with_inference_grants(grant)
            .with_ttl(datetime.timedelta(minutes=5)).to_jwt())


def summarize(name, events):
    final = [(at, text) for at, kind, text in events if kind == "final_transcript"]
    if not final:
        raise RuntimeError("no final text")
    # Final segments only. Never let a match in a provisional draft count.
    text = norm(" ".join(part for _, part in final))
    probes = CHECK[name].copy()
    if name == "paltiel":
        probes["phonetic"] = "spil sich nisht arum"
    if name == "tanya":
        probes["source"] = "medrash tanchuma|midrash tanchuma|מדרש תנחומא"
        probes["wrong_source"] = "medrash chanukah|midrash chanukah|מדרש חנוכה"
    return dict(first_ms=events[0][0], first_final_ms=final[0][0],
                last_final_ms=final[-1][0], finals=len(final),
                markers=[key for key, phrases in probes.items() if has(text, phrases)])


async def read(ws, start, events):
    async for raw in ws:
        at = round((CLOCK() - start) * 1000)
        item = json.loads(raw)
        kind = item.get("type", "")
        if kind in TYPES:
            text = item.get("transcript", "")
            if text and text.strip():
                events.append((at, kind, text))
        elif kind.startswith("error") or kind.startswith("session.handoff") or "fallback" in kind:
            raise RuntimeError("inference stopped")
        elif kind == "session.closed":
            return


async def listen(alias, name, raw):
    model, hz = MODELS[alias]
    chunks = await asyncio.to_thread(lambda: list(blocks(raw, hz)))
    headers = {"Authorization": "Bearer " + bearer()}
    events = []
    async with FixedOrigin(HOST + urlencode({"model": model}), additional_headers=headers,
                           open_timeout=20, close_timeout=4) as ws:
        await ws.send(json.dumps({"type": "session.create", "model": model,
                                  "handoff_protocol": 2, "settings": {
                                      "encoding": "pcm_s16le", "sample_rate": str(hz), "extra": {}}}))
        ack = json.loads(await asyncio.wait_for(ws.recv(), timeout=25))
        if ack.get("type") != "session.created" or ack.get("model", model) != model:
            raise RuntimeError("session not confirmed")
        start = CLOCK()
        rx = asyncio.create_task(read(ws, start, events))
        try:
            async def send(payload):
                if rx.done():
                    rx.result()
                    raise RuntimeError("closed early")
                await ws.send(payload)
            report = await replay(chunks, send, start)
            deadline = CLOCK() + 12
            while not rx.done() and CLOCK() < deadline:
                if events and events[-1][1] == "final_transcript" and events[-1][0] >= report["sent_ms"] - 1:
                    if CLOCK() - start - events[-1][0] / 1000 >= 3:
                        break
                await asyncio.wait({rx}, timeout=.1)
            if rx.done():
                rx.result()
            else:
                await ws.send('{"type":"session.close"}')
        finally:
            rx.cancel()
            await asyncio.gather(rx, return_exceptions=True)
        report.update(summarize(name, events))
        report["final_observed_after_audio"] = report["last_final_ms"] >= report["sent_ms"] - 1
        return report


async def main(folder):
    clips = inputs(Path(folder))
    async def run(alias):
        for name, audio in clips.items():
            try:
                async with asyncio.timeout(len(audio) / 32000 + 80):
                    stats = await listen(alias, name, audio)
                print("TIMING", alias, name, json.dumps(stats), flush=True)
                if not stats["final_observed_after_audio"]:
                    print("STOP", alias, name, "unconfirmed_tail", flush=True)
                    return False
            except Exception as exc:
                status = getattr(getattr(exc, "response", None), "status_code", None)
                print("STOP", alias, name, type(exc).__name__, status, flush=True)
                return False
        return True
    return int(not all(await asyncio.gather(*(run(alias) for alias in MODELS))))


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] != "--free-build":
        raise SystemExit("Verify the Build plan and use --free-build PCM_DIRECTORY")
    if not all(os.environ.get(k) for k in ("LIVEKIT_API_KEY", "LIVEKIT_API_SECRET")):
        raise SystemExit("Both LiveKit project credentials are required")
    sys.exit(asyncio.run(main(sys.argv[2])))
