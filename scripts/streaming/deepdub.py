"""One 1x replay of the four verified speech excerpts per setting, using Deepdub's
documented public demo only. Never print audio, recognition results or keys.
"""
import asyncio
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import zlib

from websockets.exceptions import InvalidStatus, ConnectionClosed
from compare import CLOCK, FixedOrigin, TERMS, frames, inputs

URL = "wss://wsgw.deepdub.ai/transcribe-websocket"
DOCS = "https://docs.deepdub.ai/api-reference/overview.md"
TRIAL_ID = "5c70313b6a45137fbb2a39bda5cbc83ddae85da82dd14d2579ddac10bca8cc9b"


def demo():
    page = subprocess.check_output(["curl", "-fsSL", "--proto", "=https", "--retry", "1",
                                    "--max-time", "25", DOCS])
    keys = set(re.findall(rb"dd-0{12,}[a-f0-9]+", page))
    return next(k.decode() for k in keys if hashlib.sha256(k).hexdigest() == TRIAL_ID)


def seal(report, cert):
    # Return the runner's short-lived review copy only to the local analyst.
    compact = zlib.compress(json.dumps(report, ensure_ascii=False).encode())
    r = subprocess.run(["openssl", "cms", "-encrypt", "-aes-256-gcm", "-binary",
                        "-outform", "DER", cert], input=compact, check=True,
                       stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    return base64.b64encode(r.stdout).decode()


async def send(ws, audio, start, result):
    delay = []
    for due, chunk in frames(audio):
        while (left := start + due - CLOCK()) > 0:
            await asyncio.sleep(left)
        delay.append((CLOCK() - start - due) * 1000)
        await ws.send(chunk)
    result["late_ms"] = [round(sorted(delay)[int(.95 * len(delay))], 2), round(max(delay), 2)]
    await ws.send("")


async def listen(ws, start, out):
    async for raw in ws:
        at = round((CLOCK() - start) * 1000)
        data = json.loads(raw)
        if data.get("error_code") or data.get("error_message"):
            out["code"] = int(data.get("error_code") or 0)
            return
        for t in data.get("tokens") or []:
            piece = t.get("text", "")
            if not piece.strip():
                if piece and t.get("is_final"):
                    out["words"].append([at, piece, None, None, None])
                continue
            if piece == "<end>":
                if t.get("is_final"):
                    out["ends"].append(at)
                continue
            if any(c.isalnum() for c in piece):
                out.setdefault("first", at)
            if t.get("is_final"):
                out["words"].append([at, piece, t.get("start_ms"), t.get("end_ms"), t.get("language")])
        if data.get("finished"):
            out["finished"] = at
            return


async def run(label, audio, assisted, key, cert):
    config = dict(model="chorus", audio_format="pcm_s16le", sample_rate=16000,
                  num_channels=1, enable_endpoint_detection=True)
    if assisted:
        config["context"] = {"terms": TERMS}
    out = dict(words=[], ends=[])
    try:
        async with asyncio.timeout(len(audio) / 32000 + 42):
            async with FixedOrigin(URL, additional_headers={"Authorization": "Bearer " + key},
                                   open_timeout=18, close_timeout=4) as ws:
                await ws.send(json.dumps(config, ensure_ascii=False))
                start = CLOCK()
                tx = asyncio.create_task(send(ws, audio, start, out))
                try:
                    await listen(ws, start, out)
                finally:
                    if not tx.done():
                        tx.cancel()
                    await asyncio.gather(tx, return_exceptions=True)
    except InvalidStatus as exc:
        out["http"] = exc.response.status_code
    except ConnectionClosed as exc:
        out["close"] = exc.rcvd.code if exc.rcvd else 1006
    except Exception as exc:
        out["exception"] = type(exc).__name__
    name = label + ("-terms" if assisted else "-auto")
    print("RUN", name, {k:v for k,v in out.items() if k not in ("words", "ends")}, flush=True)
    if out["words"]:
        print("PRIVATE", name, seal(out, cert), flush=True)
    return bool(out.get("finished") and "late_ms" in out and out["words"])


async def main(folder, cert):
    clips = inputs(Path(folder))
    seal({"check": True}, cert)
    key = demo()
    print("Demo ready", flush=True)
    # Start one stream by itself. Do not open more connections on a failed trial.
    if not await run("zeira", clips["zeira"], False, key, cert):
        return 1
    tasks = [("zeira", True), ("braun", False), ("braun", True),
             ("paltiel", False), ("paltiel", True), ("tanya", False), ("tanya", True)]
    # At most two 1x streams. No automatic retries, no paid credentials.
    async def one(track):
        ok = []
        for label, assisted in track:
            passed = await run(label, clips[label], assisted, key, cert)
            ok.append(passed)
            if not passed:
                break
        return all(ok)
    return int(not all(await asyncio.gather(one(tasks[::2]), one(tasks[1::2]))))


if __name__ == "__main__":
    sys.exit(asyncio.run(main(*sys.argv[1:])))
