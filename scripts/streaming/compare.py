"""Run one bounded 1x streaming evaluation. Raw text goes only to a local private file."""
import asyncio
from collections import deque
import hashlib
import json
import math
import os
from pathlib import Path
import sys
import time
from urllib.parse import urlencode

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed, InvalidStatus
from inputs import CASES

ENDPOINT = 'wss://streaming.eu.assemblyai.com/v3/ws'
BASE = 'assemblyai-stt-3-7-realtime'
AGENT = BASE + '-agent'
# One list for every clip, drawn from glossary 2026-12-22.2. The last three
# are controls. No chapter number, complete idioms or dates from the test.
TERMS = [
    'Chabad', 'חב״ד', 'Chassidus', 'חסידות', 'Farbrengen', 'התוועדות', 'פארברענגען',
    'Lubavitch', 'ליובאוויטש', 'Maamar', 'מאמר', 'Sicha', 'שיחה', 'Rebbe', 'רבי',
    'Alter Rebbe', 'אדמו״ר הזקן', 'Hiskashrus', 'התקשרות', 'Hisgalus', 'התגלות',
    'Yom Tov', 'יום טוב', 'Nefesh HaBehamis', 'נפש הבהמית', 'Shechinah', 'שכינה',
    'Sitra Achra', 'סטרא אחרא', 'Tanya', 'תניא', 'Dirah b’Tachtonim', 'דירה בתחתונים',
    'Chanukah Gelt', 'אפשערעניש', 'תומכי תמימים',
]
FOCUS = {'voice_focus': 'far-field'}
MODES = {
    'standard': {'speech_model': BASE},
    'agent': {'speech_model': AGENT},
    'focus': {'speech_model': AGENT, **FOCUS},
    'terms': {'speech_model': AGENT, **FOCUS, 'keyterms_prompt': json.dumps(TERMS, ensure_ascii=False)},
}
CLOCK = time.monotonic
RATE = 32000  # 16 kHz x 2 bytes
FRAME = RATE // 10
STOP = '{"type":"Terminate"}'


class FixedOrigin(connect):
    def process_redirect(self, exc):
        # Never forward an authorization header to another URL.
        return exc


class Halt(Exception):
    """Only hard-coded diagnostic codes may reach the public log."""


def inputs(folder):
    result = {}
    for name, (_, _, _, duration, _, digest) in CASES.items():
        path = folder / (name + '.pcm')
        if path.is_symlink() or path.stat().st_size != duration * RATE // 100:
            raise Halt('length')
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise Halt('checksum')
        result[name] = data
    return result


def frames(data):
    # Fold a tail under 50 ms into the preceding frame without adding silence.
    pos = 0
    while pos < len(data):
        end = min(pos + FRAME, len(data))
        if len(data) - end < FRAME // 2:
            end = len(data)
        yield end / RATE, data[pos:end]
        pos = end


def check_begin(event, mode):
    if event.get('type') != 'Begin':
        raise Halt('no_begin')
    cfg = event.get('configuration') or {}
    if cfg.get('model') != MODES[mode]['speech_model']:
        raise Halt('model_mismatch')
    if cfg.get('voice_focus') != MODES[mode].get('voice_focus'):
        raise Halt('focus_mismatch')
    return {k: cfg.get(k) for k in ('model', 'voice_focus', 'mode', 'api_version')}


async def capture(ws, start, duration, out):
    # Track all partial replacements. Never append successive text from the same turn.
    while True:
        raw = await ws.recv()
        at = round(1000 * (CLOCK() - start), 2)
        event = json.loads(raw)
        kind = event.get('type')
        if kind == 'Turn':
            text = event.get('transcript') or ''
            words = event.get('words') or []
            final = bool(event.get('end_of_turn'))
            out['events'].append([at, event['turn_order'], final, event.get('language_code'),
                                  text, words[0]['start'] if words else None,
                                  words[-1]['end'] if words else None,
                                  event.get('turn_is_formatted')])
        elif kind == 'Termination':
            out['closed_ms'] = at
            out['audio_s'] = event['audio_duration_seconds']
            out['session_s'] = event['session_duration_seconds']
            if abs(out['audio_s'] - duration) > 1.01:
                raise Halt('duration_mismatch')
            return
        elif kind == 'Error' or event.get('error'):
            raise Halt('provider_error')


async def stream(ws, data, mode):
    stopped = False
    task = None
    try:
        begin = json.loads(await asyncio.wait_for(ws.recv(), 8))
        out = {'config': check_begin(begin, mode), 'events': []}
        duration = len(data) / RATE
        drift = []
        start = CLOCK()
        task = asyncio.create_task(capture(ws, start, duration, out))
        for when, chunk in frames(data):
            due = start + when
            while (delay := due - CLOCK()) > 0:
                await asyncio.sleep(delay)
            if task.done():
                task.result()
                raise Halt('ended_early')
            lag = CLOCK() - due
            if lag > 0.100:
                raise Halt('pacing')
            drift.append(lag * 1000)
            await ws.send(chunk)
        out['sent_ms'] = round(1000 * (CLOCK() - start), 2)
        out['p95_late_ms'] = round(sorted(drift)[math.ceil(.95 * len(drift)) - 1], 2)
        out['max_late_ms'] = round(max(drift), 2)
        await ws.send(STOP)
        stopped = True
        await asyncio.wait_for(task, 12)
        return out
    finally:
        if not stopped:
            try:
                await asyncio.wait_for(ws.send(STOP), 2)
            except Exception:
                pass
        if task is not None:
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)


async def one(mode, data, key):
    query = urlencode(dict(sample_rate=16000, encoding='pcm_s16le', mode='balanced',
                           language_detection='true', inactivity_timeout=10, **MODES[mode]))
    async with asyncio.timeout(len(data) / RATE + 36):
        async with FixedOrigin(ENDPOINT + '?' + query, additional_headers={'Authorization': key},
                               compression=None, proxy=None, open_timeout=10, close_timeout=3) as ws:
            return await stream(ws, data, mode)


def summarize(out, duration):
    texts = [row for row in out['events'] if row[4].strip()]
    finals = [row for row in texts if row[2]]
    return dict(first_ms=round(texts[0][0]) if texts else None, finals=len(finals),
                drained_ms=round(out['closed_ms'] - 1000 * duration),
                clock_p95_ms=out['p95_late_ms'], billed_s=out['session_s'])


def diagnostic(exc):
    if isinstance(exc, Halt):
        return str(exc)
    if isinstance(exc, InvalidStatus):
        return 'http_' + str(int(exc.response.status_code))
    if isinstance(exc, ConnectionClosed):
        return 'closed_' + str(exc.rcvd.code if exc.rcvd else 0)
    return type(exc).__name__


async def run(folder, output, selected):
    # Fixed clips and modes only. Up to 2 simultaneous streams and at most
    # 4 connections per 62s. No retries or fallback to paid models.
    audio = inputs(folder)
    key = os.environ.pop('ASSEMBLYAI_API_KEY', '').strip()
    if not key or not all(33 <= ord(c) <= 126 for c in key):
        raise Halt('credential')
    starts = deque(maxlen=4)
    failed = False
    for modes in (('standard', 'agent'), ('focus', 'terms')):
        todo = [m for m in modes if m in selected]
        if not todo:
            continue
        # Start with a short clip and interleave each long clip with a short one.
        for name in ('zeira', 'paltiel', 'braun', 'tanya'):
            if len(starts) + len(todo) > 4:
                await asyncio.sleep(max(0, starts[len(starts) + len(todo) - 5] + 62 - CLOCK()))
            starts.extend(CLOCK() for _ in todo)
            print('Streaming', name, *todo, flush=True)
            replies = await asyncio.gather(*(one(m, audio[name], key) for m in todo), return_exceptions=True)
            for mode, result in zip(todo, replies):
                if isinstance(result, BaseException):
                    print(name, mode, diagnostic(result), flush=True)
                    failed = True
                    continue
                # Do not place raw provider payloads, headers, IDs or tokens into results.
                encoded = json.dumps([name, mode, result], ensure_ascii=False)
                if key in encoded:
                    raise Halt('invalid_response')
                output.write(encoded + '\n')
                output.flush()
                print(name, mode, summarize(result, len(audio[name]) / RATE), flush=True)
            if failed:
                return 1
    return 0


if __name__ == '__main__':
    os.umask(0o077)
    try:
        selected = sys.argv[3:] or list(MODES)
        if not set(selected) <= MODES.keys():
            raise Halt('mode')
        with open(sys.argv[2], 'x', encoding='utf-8') as dest:
            sys.exit(asyncio.run(run(Path(sys.argv[1]), dest, selected)))
    except Exception as exc:
        print('Stopped:', diagnostic(exc), file=sys.stderr)
        sys.exit(1)
