"""Replay verified 770 speech at 1x, or check pacing locally with no network."""
import asyncio
from array import array
from base64 import b64encode
import json
import math
from pathlib import Path
import subprocess
import sys

from compare import CLOCK, RATE, frames, inputs

MODELS = {
    "mai": ("microsoft/mai-transcribe-2-streaming", 16000),
    "gpt": ("openai/gpt-live-transcribe", 24000),
}


def resample(raw, hz):
    if hz == 16000:
        return raw
    cmd = ["ffmpeg", "-nostdin", "-loglevel", "error", "-f", "s16le", "-ar",
           "16000", "-ac", "1", "-i", "pipe:0", "-ar", str(hz), "-ac", "1",
           "-f", "s16le", "pipe:1"]
    out = subprocess.run(cmd, check=True, input=raw, stdout=subprocess.PIPE).stdout
    if len(out) * 16000 != len(raw) * hz:
        raise ValueError("resampling changed duration")
    return out


def blocks(raw, hz):
    """Use the original 16 kHz clock and energy for both speech engines."""
    data = resample(raw, hz)
    last = offset = quiet = 0
    for elapsed, chunk in frames(raw):
        end = round(elapsed * hz) * 2
        samples = array("h", chunk)
        if sys.byteorder != "little":
            samples.byteswap()
        # A pause is at least 400 ms of consecutive chunks below -40 dBFS RMS.
        low = sum(x*x for x in samples) < len(samples) * (32768 * .01)**2
        quiet = quiet + len(chunk) if low else 0
        since = round(elapsed * RATE) - last
        commit = (since >= RATE * 10 or (since >= RATE * 2 and quiet >= RATE * .4))
        # Keep a very short tail with the preceding turn.
        if 0 < len(data) - end < hz:
            commit = False
        if end == len(data):
            commit = True
        if commit:
            last, quiet = round(elapsed * RATE), 0
        yield elapsed, data[offset:end], commit
        offset = end


async def replay(chunks, send, start):
    deadlines, commits = [], []
    for due, data, commit in chunks:
        payload = json.dumps({"type": "input_audio", "audio": b64encode(data).decode()})
        while (left := start + due - CLOCK()) > 0:
            await asyncio.sleep(left)
        deadlines.append((CLOCK() - start - due)*1000)
        await send(payload)
        if commit:
            commits.append(round(due * 1000))
            await send('{"type":"session.finalize"}')
    return dict(sent_ms=round((CLOCK() - start)*1000), chunks=len(deadlines),
                commit_ms=commits, p95_ms=round(sorted(deadlines)[math.ceil(.95*len(deadlines))-1], 2),
                max_ms=round(max(deadlines), 2))


async def offline(folder):
    """One shared clock, no sockets or credentials. Check the whole stream."""
    import base64
    for name, raw in inputs(folder).items():
        async def inspect(hz, chunks, start):
            got = bytearray()

            async def accept(payload):
                msg = json.loads(payload)
                if msg["type"] == "input_audio":
                    got.extend(base64.b64decode(msg["audio"], validate=True))
                    if len(got) > (CLOCK() - start) * hz * 2 + 1:
                        raise RuntimeError("audio sent early")
            report = await replay(chunks, accept, start)
            if got != await asyncio.to_thread(resample, raw, hz):
                raise RuntimeError("audio mismatch")
            return report

        jobs = [(hz, list(blocks(raw, hz))) for _, hz in MODELS.values()]
        start = CLOCK()
        reports = await asyncio.gather(*(inspect(hz, items, start) for hz, items in jobs))
        if reports[0]["commit_ms"] != reports[1]["commit_ms"]:
            raise RuntimeError("boundary mismatch")
        print("OFFLINE", name, json.dumps(reports), flush=True)


if __name__ == "__main__":
    asyncio.run(offline(Path(sys.argv[1])))
