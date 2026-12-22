# Four-clip streaming evaluation

This harness evaluates the private 770 pilot. It runs outside the caption site. Only the source code and aggregate findings belong in Git. The audio, credentials, transcripts and review keys stay out of it.

## Offline checks

Use Linux, Python 3.12 with websockets 16.0 and FFmpeg 7.1.6. From this directory run `python -m unittest -v`. The tests use artificial data and require no account. The separate input check, `python inputs.py <private-temporary-directory>`, downloads the beginning of four publicly linked recordings from the roadmap and checks the exact 16 kHz mono samples against fixed SHA-256 values. A source timeout or mismatch invalidates the preparation. Do not substitute a different recording.

## Live test protocol

Only run on approved material with available trial credits. Confirm the billing state in the dashboard before using a key. The GitHub Actions test uses a standard Linux runner, one reviewed commit on the evaluation branch and an Actions secret scoped to the comparison step. Do not enable this on pull requests or untrusted branches.

1. Recreate and verify all four excerpts in temporary storage with no access to the provider credential. Start a fresh session for each combination. Never send a clip if the model or Voice Focus setting in the session confirmation differs from what was requested.
2. Compare Realtime and Realtime-Agent. Then use Realtime-Agent with far-field Voice Focus, first without vocabulary and then with the same 36 glossary entries on every recording. Two sessions can listen to the same input at once. Each receives all samples at the normal rate, including pauses. No language steering or reference transcripts are supplied. Request language labels. [Yiddish is outside the documented streaming languages](https://www.assemblyai.com/docs/faq/language-support-for-real-time-transcription).
3. Use a monotonic clock to send 100 ms blocks only after the last sample in each block is due. A final tail shorter than 50 ms is joined to the previous block. Reject delays over 100 ms. Send Terminate and wait for the final turns and duration receipt. Stop on a failed pair without retries. Use the [EU streaming endpoint](https://www.assemblyai.com/docs/streaming/endpoints-and-data-zones). No translation API, fallback service or live microphone is used.
4. Review the final wording independently from the language labels. For Hebrew, compare with the 16-word reference. For Braun look for the Rebbe’s kapitel, the connection, and 119. For Paltiel check the Yiddish negation and both weekdays. For Tanya separate the actual quotation from the later explanation. The prompted list contains Rebbe, Hisgalus and Dirah b’Tachtonim, so recovery of these terms counts as assisted. Never supply the target chapter number or whole Yiddish idiom. Review any occurrence of the three control terms against the audio.
5. Report first nonempty text from replay start, revisions within a turn and final receipt relative to the last estimated word end. The latter uses the recognizer’s own timestamps. A partial turn can be replaced, and a final turn can be wrong. Time to a correct translation on the listener’s screen still requires a separate test.

The raw result file produced by `compare.py` is private. On the runner, encrypt it for the reviewer before uploading a single short-lived artifact and remove plaintext. Log only numeric summaries and diagnostic codes. The one-time workflow guards prevent an ordinary rerun from spending additional credits.
