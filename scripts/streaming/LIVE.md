# 770 live replay

This is the test branch. Nothing here changes the caption service.

Use only the four cleared speech excerpts. Follow the input preparation in [the original replay](./README.md) to obtain verified 16 kHz mono PCM in a private directory. The loader checks all four durations and SHA-256 values before any connection opens.

## Rehearse offline

From this directory with Python 3.12, FFmpeg and websockets 16.0 installed, run the following commands. Set PCM_DIR to the private directory first.

```bash
python -m unittest -v test_live_1x test_chorus_check
python live_1x.py "$PCM_DIR"
```

The replay checks every byte at both sample rates. It uses the duration of the source audio to release the next block, even if processing ran late. Each clip has its own clock. No sound is played. OFFLINE lines measure local scheduling only.

## LiveKit Build

Only run on an authorized free Build project with enough remaining inference allowance. The script cannot verify the plan. Installing livekit-api 2.1.0 provides the client token helper. Supply LIVEKIT_API_KEY and LIVEKIT_API_SECRET through the test environment only. Do not put a key in a command, public log or commit.

```bash
python livekit_check.py --free-build "$PCM_DIR"
```

The [two LiveKit Inference models](https://docs.livekit.io/agents/models/stt/) receive the same timeline. Microsoft takes 16 kHz audio. GPT-Live-Transcribe takes 24 kHz audio resampled locally. Each request names one model with no fallback, vocabulary hints or fixed language. The script starts a separate session per clip per model. It stops that model on failure. The [metered rates](https://livekit.com/pricing) imply around $0.085 of included credit per complete pair of passes before rounding. Do not upgrade if a free project hits its limit.

Both models require the client to choose when to finalize. We send approximately 100 ms of PCM per block and request a final after at least two seconds and a 400 ms pause below −40 dBFS RMS, or after ten seconds, or at clip end. A tail shorter than half a second stays with the preceding segment. This is a reproducible comparison setting. It is too long for the intended audience and is not a recommendation for live captions.

The TIMING lines show elapsed milliseconds from the start of replay to the first text and the first and last nonempty final segments. They include our endpoint decisions. A final observed after the last block does not guarantee that every word was captured. Marker names are from [the existing phrase checks](./markers.py) plus selected spelling and attribution checks from the MAI 2.5 experiments. Only final text can earn a match. The process does not save the transcripts. A match is not proof of a faithful translation.

## Deepdub Chorus

The [public trial](https://docs.deepdub.ai/api-reference/stt/realtime) uses its own real-time WebSocket. Run one unhinted pass with automatic language selection and no translation. The public mode uses the demo credential from the official documentation. A failed connection stops that test immediately.

```bash
python chorus_check.py --public-trial us "$PCM_DIR"
```

For an account key, first confirm that its allowance covers streaming speech-to-text at zero cost. A voice generation trial does not establish access. Supply DEEPDUB_API_KEY privately and run `python chorus_check.py --confirmed-free-key us "$PCM_DIR"` instead, replacing `us` with `eu` for a European key. Chorus finalizes words and detects its own turn boundaries. Its first final word and another model’s first complete segment measure different things.

Neither test is enabled by adding repository secrets. Trigger a reviewed run only after verifying free credits. Report unavailable models separately from recognition errors.
