"""Offline checks. No calls to the transcription service, no credential needed."""
import asyncio
import json
import time
import unittest
from unittest.mock import patch
from pathlib import Path
import sys
import os

from compare import BASE, AGENT, RATE, STOP, MODES, CASES, Halt, check_begin, frames, stream, summarize, run
from io import StringIO


class Fake:
    def __init__(self, mode='standard', size=4800):
        self.messages = asyncio.Queue()
        self.messages.put_nowait(dict(type='Begin', configuration=dict(model=MODES[mode]['speech_model'])))
        self.sent = []
        self.duration = size / RATE

    async def recv(self):
        return json.dumps(await self.messages.get())

    async def send(self, msg):
        self.sent.append((time.monotonic(), msg))
        if msg == STOP:
            self.messages.put_nowait(dict(type='Turn', end_of_turn=True, turn_is_formatted=True,
                                          transcript='test phrase', turn_order=0, language_code='en',
                                          words=[dict(start=0, end=149)]))
            self.messages.put_nowait(dict(type='Termination', audio_duration_seconds=self.duration,
                                          session_duration_seconds=1))
        else:
            self.messages.put_nowait(dict(type='Turn', end_of_turn=False, transcript='try', turn_order=0))


class Compare(unittest.IsolatedAsyncioTestCase):
    def test_all_frames(self):
        for _, _, _, duration, _, _ in CASES.values():
            data = bytes(range(256)) * (duration * RATE // 100 // 256 + 1)
            data = data[:duration * RATE // 100]
            sent = bytearray()
            for when, part in frames(data):
                self.assertTrue(.05 <= len(part) / RATE <= .15)
                sent.extend(part)
                self.assertEqual(when, len(sent)/RATE)
            self.assertEqual(sent, data)

    def test_model_and_focus(self):
        for mode, cfg in MODES.items():
            echo = dict(model=cfg['speech_model'], voice_focus=cfg.get('voice_focus'))
            check_begin(dict(type='Begin', configuration=echo), mode)
        with self.assertRaises(Halt):
            check_begin(dict(type='Begin', configuration=dict(model=AGENT)), 'terms')

    async def test_no_audio_if_model_mismatch(self):
        ws = Fake()
        with self.assertRaises(Halt):
            await stream(ws, bytes(4800), 'agent')
        self.assertEqual([m for t,m in ws.sent], [STOP])

    async def test_pacing_then_flush(self):
        ws = Fake()
        before = time.monotonic()
        result = await stream(ws, bytes(4800), 'standard')
        self.assertGreaterEqual(ws.sent[0][0]-before, .1)
        self.assertGreaterEqual(ws.sent[1][0]-before, .15)
        self.assertEqual([m for t,m in ws.sent], [bytes(3200),bytes(1600),STOP])
        self.assertEqual(result['events'][-1][4], 'test phrase')
        self.assertEqual(summarize(result,.15)['finals'], 1)

    async def test_stop_on_error(self):
        async def refused(mode, data, key):
            raise ValueError('This message must not appear in logs')
        dest = StringIO()
        with (patch.dict(os.environ, ASSEMBLYAI_API_KEY='stub'),
              patch('compare.inputs', return_value={'zeira':bytes(3200)}),
              patch('compare.one', side_effect=refused),
              patch('sys.stdout', new_callable=StringIO) as log):
            self.assertEqual(1, await run(Path('.'), dest, MODES))
            self.assertNotIn('This message', log.getvalue())
            self.assertNotIn('stub', log.getvalue())
            self.assertEqual(dest.getvalue(), '')

if __name__ == '__main__':
    unittest.main()
