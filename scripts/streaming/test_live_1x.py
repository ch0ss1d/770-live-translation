"""Checks for the replay driver. No provider, account, or clips required."""
import unittest
from unittest.mock import patch
from array import array
import json
import asyncio

from live_1x import MODELS, blocks, RATE
from livekit_check import listen, summarize


class Channel:
    def __init__(self, model=None):
        self.model = model
        self.queue = asyncio.Queue()
        self.sent = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        pass

    async def send(self, payload):
        msg = json.loads(payload)
        self.sent.append(msg["type"])
        if msg["type"] == "session.finalize":
            await self.queue.put({"type":"final_transcript","transcript":"spil sich nisht arum"})
            await self.queue.put({"type":"session.closed"})

    async def recv(self):
        return json.dumps({"type":"session.created","model":self.model})

    async def __aiter__(self):
        while True:
            yield json.dumps(await self.queue.get())


class Checks(unittest.IsolatedAsyncioTestCase):
    def test_identical_boundaries(self):
        signal = array("h", [5000] * 32000).tobytes() + bytes(RATE//2) + bytes(RATE)
        for _, hz in MODELS.values():
            events = list(blocks(signal, hz))
            self.assertEqual([due for due, _, commit in events if commit], [2.4, 3.5])
            self.assertEqual(sum(len(chunk) for _, chunk, _ in events), 7 * hz)

    def test_no_false_hits(self):
        draft = (1, "interim_transcript", "שפילט זיך נישט ארום")
        final = (2, "final_transcript", "שפילט זיך ארום")
        result = summarize("paltiel", [draft, final])
        self.assertEqual(result["first_ms"], 1)
        self.assertEqual(result["first_final_ms"], 2)
        self.assertNotIn("idiom", result["markers"])
        self.assertNotIn("negation_yi", result["markers"])
        with self.assertRaises(RuntimeError):
            summarize("paltiel", [draft])

    async def test_mismatch_sends_no_audio(self):
        server = Channel("other")
        with patch("livekit_check.bearer", return_value="test"), patch("livekit_check.FixedOrigin", return_value=server):
            with self.assertRaises(RuntimeError):
                await listen("mai","zeira",bytes(RATE//10))
            self.assertEqual(server.sent, ["session.create"])

    async def test_final_drain(self):
        for alias, (model, _) in MODELS.items():
            server = Channel(model)
            with patch("livekit_check.bearer", return_value="test"), patch("livekit_check.FixedOrigin", return_value=server):
                stats = await listen(alias, "paltiel", bytes(RATE//10))
            self.assertEqual(server.sent, ["session.create","input_audio","session.finalize"])
            self.assertIn("phonetic", stats["markers"])
            self.assertEqual(stats["finals"], 1)


if __name__ == "__main__":
    unittest.main()
