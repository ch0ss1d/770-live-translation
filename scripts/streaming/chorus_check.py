"""One 1x pass through Deepdub Chorus. No raw transcripts or keys in logs."""
import asyncio
import json
import os
from pathlib import Path
import sys

from compare import CLOCK, FixedOrigin, RATE, inputs
from deepdub import URL, demo, send, listen
from markers import CHECK, norm, has


def metrics(clip, out):
    if "finished" not in out or "first" not in out or "late_ms" not in out:
        raise RuntimeError("incomplete stream")
    words = out["words"]
    text = norm("".join(row[1] for row in words))
    lexical = [row for row in words if norm(row[1])]
    if not lexical:
        raise RuntimeError("no final words")
    return dict(first_ms=out["first"], first_final_word_ms=lexical[0][0],
                last_final_word_ms=lexical[-1][0], finished_ms=out["finished"],
                turns=len(out["ends"]), schedule_delays_ms=out["late_ms"],
                markers=[key for key, patterns in CHECK[clip].items() if has(text, patterns)])


async def one(name, pcm, key, region):
    endpoint = URL if region == "us" else URL.replace("wsgw.", "wsgw.eu.")
    headers = {"Authorization": "Bearer " + key}
    result = {"words": [], "ends": []}
    async with FixedOrigin(endpoint, additional_headers=headers, open_timeout=15,
                           close_timeout=4) as ws:
        await ws.send(json.dumps(dict(model="chorus", audio_format="pcm_s16le",
                                      sample_rate=16000, num_channels=1,
                                      enable_endpoint_detection=True)))
        start = CLOCK()
        tx = asyncio.create_task(send(ws, pcm, start, result))
        try:
            await listen(ws, start, result)
            if "code" in result or "finished" not in result:
                raise RuntimeError("no completion")
            await tx
        finally:
            tx.cancel()
            await asyncio.gather(tx, return_exceptions=True)
    return metrics(name, result)


async def main(folder, mode, region):
    clips = inputs(folder)
    key = demo() if mode == "--public-trial" else os.environ["DEEPDUB_API_KEY"]
    if not key:
        raise SystemExit("Missing Deepdub trial key")
    for name, pcm in clips.items():
        try:
            async with asyncio.timeout(len(pcm)/RATE + 40):
                report = await one(name, pcm, key, region)
            print("CHORUS", name, json.dumps(report), flush=True)
        except Exception as exc:
            status = getattr(getattr(exc, "response", None), "status_code", None)
            print("STOP", name, type(exc).__name__, status, flush=True)
            return 1
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("--public-trial", "--confirmed-free-key") or sys.argv[2] not in ("us", "eu"):
        raise SystemExit("Choose --public-trial or --confirmed-free-key, us or eu, and a PCM folder")
    if sys.argv[1] == "--public-trial" and sys.argv[2] != "us":
        raise SystemExit("The documented public demo uses the US endpoint")
    sys.exit(asyncio.run(main(Path(sys.argv[3]), sys.argv[1], sys.argv[2])))
