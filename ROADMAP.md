# 770 Translation · Should we train our own AI model?

**December 23, 2026 · Keep testing existing models with a fluent reviewer.** Hold off on training a model or publishing unattended captions. Even a smooth translation can omit the Rebbe, change a chapter number or reverse the point of a Yiddish expression.

Our goal is to let someone follow a farbrengen in English, Hebrew or Yiddish, even when a speaker changes language mid-sentence. Two separate decisions matter. Can the system hear the words accurately in a crowded room? Can it translate their meaning quickly enough for a listener to follow?

| Task | What we would use for the next test | What remains uncertain |
| --- | --- | --- |
| Recorded Hebrew | Keep ivrit.ai Hebrew Whisper Large V3 as the local baseline. Compare MAI-Transcribe-2.5 for recorded speech. | Both made two word edits on the 770 clip and missed the reference to the Rebbe. |
| Recorded Yiddish and mixed speech | Start with Sofer for the Yiddish kapitel. Compare MAI with a Yiddish specialist on short switches. | Only Sofer clearly caught 119 on Braun. MAI caught Paltiel’s negation in context and lost it in isolation. |
| Translation | Keep glossary protection on for reviewed terms. Compare clean text and raw transcripts separately. | Protection preserved the exact term on clean examples. A missing letter in a transcript can prevent a match, and the surrounding sentence can still change meaning. |
| Live captions | Try short, stable phrases with reviewer approval and a parallel Yiddish specialist. | AssemblyAI produced early drafts but took 40–69 seconds to finalize the first segment on the longer clips. We still need to time approved translations on screen. |

[Live replay status](#live-replay-access-and-timing) · [MAI 2.5](#mai-transcribe-25) · [Deepdub](#deepdub-chorus) · [AssemblyAI results](#assemblyai-stt-37) · [Streaming comparison](#normal-speed-streaming-comparison) · [December 22 results](#december-22-results) · [Hebrew scores](#which-models-should-we-try-first) · [Next tests](#what-to-test-next) · [Model shortlist](#shortlist-for-the-next-comparison) · [Roadmap](#roadmap)

## December 23 results

**Keep the surrounding speech when the language changes.** In one mixed-language passage, the model lost the negation when it heard only the Yiddish words. The same model captured it in an eight-second excerpt. For the next live rehearsal, compare a short excerpt and a longer one in parallel. Let the reviewer resolve disagreements before a name, number, negation or source reaches the screen.

### Live replay access and timing

**No new live accuracy or latency scores.** We verified the [four original recordings](#what-we-learned-from-sofer) and rehearsed both audio formats locally at 1×. The three services have **zero completed streams out of four planned per model**. No service returned a transcript. They do not change the [earlier streaming comparison](#normal-speed-streaming-comparison).

| Target | What happened | Next free test |
| --- | --- | --- |
| [Microsoft MAI-Transcribe-2-Streaming](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe-2-streaming) | Stream accepted the single-model configuration. All four session starts returned `model_failed` before the audio stage. These were connection attempts, not one replay per clip. All four usage entries showed zero cost. | Request the exact [Microsoft streaming model](https://docs.livekit.io/agents/models/stt/) on LiveKit Build. The recorded 2.5 results below are separate. |
| [OpenAI GPT-Live-Transcribe](https://docs.livekit.io/agents/models/stt/openai/) | No credential with confirmed free access was available. No inference request was made. | Use the same free Build project. Send the 24 kHz version with the same segment boundaries as Microsoft. |
| [Deepdub Chorus](#deepdub-chorus) | The public trial returned HTTP 403 again on the first connection. The connection failed before the first Zeira block. | Confirm free real-time speech recognition on a region-matched account key, or retry once the public trial works. |

**Local check.** Zeira (9.18 s), Braun (12.00 s), Paltiel (59.35 s) and Tanya 36 (115.84 s) total 196.37 seconds. We checked the original 16 kHz PCM hashes, resampled locally to 24 kHz and verified both streams byte for byte against their corresponding inputs. The two audio formats had identical timing boundaries, with 1,964 blocks and 26 simulated requests to finalize a segment per pass. Each file finished within 9 ms of its original length in the corrected rehearsal. The [replay code](https://github.com/ch0ss1d/770-live-translation/blob/0777d2b5058c1dedfc785e553f61ed30c36bafe4/scripts/streaming/LIVE.md) sends roughly 100 ms at a time. This measures local pacing only. The separate [offline tests](https://github.com/ch0ss1d/770-live-translation/actions/runs/51503528891) check audio framing, model mismatches, draft corrections and incomplete streams.

**Free allowance.** On the [published LiveKit rates](https://livekit.com/pricing), one pass per model should use about $0.09 total in included credits for Microsoft and OpenAI. Confirm the [Build hard cap](https://docs.livekit.io/deploy/admin/quotas-and-limits/) and remaining allowance before running. Use the same test project's `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`. The separate `DEEPDUB_API_KEY` requires free Chorus access. Configure values only in Actions secrets. Keep recordings, credentials and raw transcripts out of Git.

When access works, measure the first draft, the first final segment and the delay until a correct translation can stay on screen. Count missed names, chapter numbers, negations and quotations separately. The client requests finalization for Microsoft and OpenAI after a pause or roughly ten seconds. Chorus finalizes individual words. Compare complete phrases on the same audio clock.

### MAI-Transcribe-2.5

We tested [Microsoft’s recorded model](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe) through [Stream](https://getstream.io/agents/with/microsoft/). The [same four recordings](#what-we-learned-from-sofer) totaled 196.37 seconds at their original speed. Only Zeira came from the 770 event. Each file ran once without hints and once with the [same 36 glossary entries](https://github.com/ch0ss1d/770-live-translation/blob/29c8653f57d0b71c1867b33f64885d7e8214f9ce/scripts/streaming/compare.py) used for AssemblyAI. Each response supplied a single language label. There is no evidence here of reliable switch detection within a sentence.

| Recording | What a listener would get | What still needs review |
| --- | --- | --- |
| Zeira · Hebrew | Both runs preserved the travel plans, Yerushalayim and both לחיים toasts. Each had **2 edits against 16 words**, tying ivrit.ai Large on this clip. | Both missed the Rebbe in והרבי בראשנו (“with the Rebbe leading us”). One edit reflects a false start smoothed in the reference. Never infer the missing name from בראשנו alone. |
| Braun · Yiddish | Both labeled it German. The Rebbe’s kapitel and daily recitation were recognizable. The connection to the Rebbe was clearer with hints. | The final syllables resembled the chapter number. Neither run established קי״ט (119) unambiguously. Hold the number for review. |
| Paltiel · mixed | Both labeled it English and retained a phonetic version of שפילט זיך נישט ארום, including **נישט**. Here the Rebbe “doesn’t fool around.” The hints helped Yom Tov and Lubavitch. | Both weekdays were recognizable by sound. The word “every” was fragmentary. Check the whole joke about every Monday and Thursday being a Yom Tov. |
| Tanya 36 · English and Loshon Kodesh | Both labeled it English. The speaker’s explanation conveyed the dwelling in the lower realms. Hints improved Hisgalus, Nefesh HaBehamis and Shechinah. | The words around דירה בתחתונים ran together in transliteration. The explanation cannot certify the quotation. Both full-glossary trials named the wrong source. |

**The glossary introduced a source error.** Without hints the Tanya transcript identified Midrash Tanchuma. With all 36 hints it gave Chanukah in place of Tanchuma twice. Removing only “Chanukah Gelt” restored Tanchuma in both trials and kept the three terminology improvements. We never supplied Tanchuma. This one recording supports testing smaller, topic-specific lists and checking for parts of irrelevant phrases as well as complete phrases.

**How much context helped?** We tested each cut with automatic detection, once without hints and once with the reduced 35-term list. Offsets are seconds within the published test excerpts.

| Recording | Short cut | Eight-second cut |
| --- | --- | --- |
| Zeira | 4.10–5.95 · missed the Rebbe | 0–8 · still missed the Rebbe |
| Braun | 7.45–12 · unclear number | 4–12 · still unclear |
| Paltiel | 6.66–8.30 · both lost the idiom. The labels were German without hints and Hebrew with hints. | 2–10 · both retained the negated idiom phonetically and labeled the file English. |
| Tanya | 100.20–104.20 · labeled Hebrew. Recognized בתחתונים but garbled the words before it. | 98–106 · labeled English. The quotation was phonetically recognizable. Verify its exact wording. |

The Paltiel window includes 1.70 seconds after the phrase ends. A live test must count that delay. The eight main full-file calls took a median **7.50 seconds after starting the upload command**, including process startup and network time. These file tests measure neither time to first caption nor translation delay. Microsoft lists [MAI-Transcribe-2-Streaming](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe-2-streaming) separately. Its [streaming test](#live-replay-access-and-timing) stopped before transcription.

<details>
<summary>Method and checks</summary>

- All 27 completed responses identified Microsoft MAI-Transcribe-2.5. We used the Stream US guest trial with free credit, CLI 1.31.0, inline recording transcription, verbatim mode, automatic language detection and a single model target. No fallback model, translation or voice generation. The [model card](https://microsoft.ai/pdf/MAI-Transcribe-2.5-Model-Card-Memo.pdf) includes English and Hebrew among 65 languages. Yiddish is unlisted.
- The [27 checks](https://github.com/ch0ss1d/770-live-translation/blob/29c8653f57d0b71c1867b33f64885d7e8214f9ce/scripts/streaming/mai_checks.csv) cover eight full-file comparisons, three additional source-name checks, eight short cuts and eight longer cuts. The [offline audit](https://github.com/ch0ss1d/770-live-translation/blob/29c8653f57d0b71c1867b33f64885d7e8214f9ce/scripts/streaming/mai_audit.py) verifies the model, durations, labels and selected wording against private responses. The source and phonetic checks were added after reviewing results. They describe these examples only. Spelling matches cannot certify meaning.
- Only the full Zeira file was scored against the [earlier 16-word Hebrew reference](#which-models-should-we-try-first). The other checks use the existing listening notes. These examples still need independent fluent review. No raw audio or provider transcripts are in the repository.

</details>

### Deepdub Chorus

**Access blocked, no score.** The [real-time API](https://docs.deepdub.ai/api-reference/stt/realtime) offers provisional and final words and automatic language detection per utterance. Its 22 listed languages include Hebrew and English. Yiddish is unlisted. Translation requires a separate step.

The public trial returned HTTP 403 before it accepted audio on the US endpoint, including in the [1× replay job](https://github.com/ch0ss1d/770-live-translation/actions/runs/51500036647). The EU endpoint returned HTTP 404 locally. The official file demo could not open the connection with Zeira selected. No speech was scored. Verify working free speech-to-text access before replaying the clips. Measure delay to stable, correctly translated phrases as well as the first provisional word.

## December 22 results

### Normal-speed streaming comparison

**December 22, 2026 · Keep a fluent reviewer in control.** We tested AssemblyAI, EmbeddingGemma and Gladia on the same recordings. Gemini Transcribe Live 1 remains pending.

We replayed [the same four files](#what-we-learned-from-sofer) separately at 1×. Their audio matches the earlier cuts. They total 196.37 seconds and only Zeira comes from the target 770 event. Tests used local CPU time and free provider credits. Only one AssemblyAI configuration received glossary hints. We measured speech recognition. Translation, review and display delays remain unmeasured.

#### AssemblyAI STT 3.7

**Use partial text for the reviewer only.** All four settings produced early drafts. Waiting for the first finalized segment would leave the screen blank for 40–69 seconds on the two longer talks. Sending every draft directly to listeners would expose frequent revisions.

| Streaming setting | Median time to first text | First finalized segment, Paltiel | First finalized segment, Tanya 36 |
| --- | ---: | ---: | ---: |
| Realtime | 1.43 s | 61.71 s | 68.84 s |
| Realtime-Agent | 0.64 s | 46.71 s | 44.35 s |
| Agent + far-field Voice Focus | 0.68 s | 46.91 s | 40.43 s |
| Agent + Voice Focus + 36 glossary terms | 0.84 s | 44.60 s | 40.54 s |

All times start at the beginning of playback. First text is the first nonempty response, even a fragment. Each median uses eight streams (four clips, two passes). The final columns use the second pass and show when the service marked its first nonempty segment as final. On that pass, 29 of 30 turns had at least one change to earlier text after ignoring case and punctuation. An incomplete word becoming a longer word can count as a revision. These figures exclude translation, review and screen rendering.

**Which words survived?** On the second pass we checked the final text against [specified spellings and variants](https://github.com/ch0ss1d/770-live-translation/blob/2246ff87a0953d188c661db8be1b1519669f3761/scripts/streaming/markers.py). A miss can reflect spelling, paraphrase, omission or a recognition error. These checks cannot certify meaning.

| Recording | What the checks found across the four settings |
| --- | --- |
| Zeira · 770 | All four matched a form of בראשנו and the destination, Yerushalayim. None matched והרבי בראשנו or the tested variants. Without the Rebbe’s name the audience loses who is leading us. |
| Braun · Yiddish | All four labeled the turn Hebrew. Each matched a word for the kapitel. None matched 119 or קי״ט. The checks for daily recitation and connection to the Rebbe also found no match. [Yiddish is outside the supported streaming languages](https://www.assemblyai.com/docs/faq/language-support-for-real-time-transcription). |
| Paltiel · mixed | Only the glossary run matched “serious man” or a tested variant. No setting matched שפילט זיך נישט ארום (“he doesn’t fool around”) or the Monday and Thursday pair. The turn spanning the idiom was labeled English or Hebrew. |
| Tanya 36 · Loshon Kodesh | All four matched words for a dwelling and the lower levels. None matched דירה בתחתונים or its tested transliterations. Only the glossary run matched a listed form of Nefesh HaBehamis. |

The glossary supplied Rebbe, Nefesh HaBehamis and the exact Tanya expression, among other terms. We held back the chapter number and the Yiddish idiom. The Nefesh HaBehamis match was assisted. None of the three unrelated control expressions appeared. Turning on Voice Focus produced no new match for the leadership phrase, chapter number, negated idiom or Hebrew quotation. Only Zeira tested the sound at 770.

<details>
<summary>Replay method, evidence and limits</summary>

- The [evaluation code](https://github.com/ch0ss1d/770-live-translation/tree/2246ff87a0953d188c661db8be1b1519669f3761/scripts/streaming) checked the mono 16 kHz PCM samples against the earlier recordings, opened a fresh EU streaming session per clip and verified the returned model and Voice Focus setting. Two configurations ran together in balanced mode with automatic language detection and no language hints. We released 100 ms blocks on the recording clock, preserving pauses and the final partial block. Each stream’s 95th percentile scheduling delay was under 2.2 ms.
- The [first 16 streams](https://github.com/ch0ss1d/770-live-translation/actions/runs/51174103596) measured timing. The workspace disconnected before we could review the encrypted text. A [second set of 16 streams](https://github.com/ch0ss1d/770-live-translation/actions/runs/51177062402) repeated the timing test and scored the predefined expressions on the runner. Wording results refer only to the second set. No raw audio or transcripts were committed or printed in workflow logs. The pilot still needs independent listening review.
- Both passes used [free streaming credits](https://www.assemblyai.com/docs/billing-and-pricing). The 32 session receipts totaled 1,632 seconds (27 min 12 s). At [published rates](https://www.assemblyai.com/pricing) that is about $0.21 in trial usage before any regional adjustment. We did not enable payment or use a translation API.

</details>

#### Local EmbeddingGemma 2 ASR

[MaorB’s streaming model](https://huggingface.co/MaorB/embeddinggemma-2-asr-hebrew-english-streaming/tree/069665d8c5b80566180735ccd59eb3f67f7226f7) supports Hebrew and English. Braun tests unsupported Yiddish. First text is measured from playback start and can be a word fragment. Finish delay is the time from the end of the audio until the recognizer finished processing it.

| Recording | Audio | First text, 480 ms chunks | First text, 960 ms chunks | Finish delay, 480 ms | Finish delay, 960 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Zeira | 9.18 s | 2.11 s | 2.50 s | 2.76 s | 1.14 s |
| Braun | 12.00 s | 2.64 s | 2.70 s | 2.28 s | 0.79 s |
| Paltiel | 59.35 s | 1.99 s | 2.59 s | 4.96 s | 0.83 s |
| Tanya 36 | 115.84 s | 1.96 s | 2.42 s | 9.78 s | 0.89 s |

**The larger chunks kept pace.** The first text appeared 0.06–0.60 s later, but on Tanya the delay at the end fell from 9.78 s to 0.89 s. All four final transcripts were identical across the two runs, including the errors.

**What listeners would miss**

- **Zeira** — ויאמר בראשינו displaced והרבי בראשנו. The listener loses the Rebbe leading us to Yerushalayim.
- **Braun** — Part of the reference to the Rebbe’s kapitel was recognizable. No clear קי״ט (119).
- **Paltiel** — The English about a serious man survived. The negation in שפילט זיך נישט ארום and the Monday and Thursday pair were lost.
- **Tanya 36** — The quotation became דיל בתחתו. The later explanation about a dwelling in the lower realms conveyed the idea. It cannot serve as a verbatim quotation. The Alter Rebbe’s name was garbled too.

**Timing check.** Both fast-mode runs used two CPU threads, PyTorch 2.11.0 and Transformers 5.19.0. After a silence warm-up, each file started a fresh session. A separate clock released 16 kHz mono PCM chunks only after their audio time elapsed. Processing took longer than the chunk duration for 304 of 408 full chunks at 480 ms and 0 of 202 at 960 ms. Across all chunks including short tails, the 95th percentile delay from each scheduled chunk end to the return of the processing call fell from 8.05 s to 0.81 s. This measures backlog and computation. It cannot tell us when a particular spoken word appeared.

A separate two-clip trial of accurate mode with four threads and 240 ms chunks finished 7.41 s late on Zeira and 7.18 s late on Braun. Those settings changed together.

#### Gladia Solaria-1 Live

The U.S. dashboard’s real-time file replay confirmed `solaria-1` on all four recordings. We enabled English, Hebrew and Yiddish together with code switching and partial results. Custom vocabulary, diarization, entity recognition and translation were off.

| Recording | Median word latency | Median final latency | What reached the final transcript |
| --- | ---: | ---: | --- |
| Zeira | — | — | Kept Yerushalayim, dropped the Rebbe and turned the closing לחיים into an English “Thank you.” |
| Braun | 227 ms | 274 ms | Both segments were labeled English. Lost the kapitel, 119 and the connection to the Rebbe. |
| Paltiel | 214 ms | 619 ms | All 21 segments were labeled English. Later references to Hei Teves and Yom Tov were recognizable. It kept “the Rebbe is a serious man” but omitted “he doesn’t fool around” and lost the Monday and Thursday pair. |
| Tanya 36 | 210 ms | 730 ms | Correctly switched to Hebrew at 1:40, garbled דירה בתחתונים, then switched back at 1:45 and retained the English explanation. Earlier it wrote “Galus” where the speaker meant hisgalus (revelation), even as it kept “revelation” in English. |

The medians are the dashboard’s own word and final latency readings at session end. We missed the final medians for Zeira. The first fragment appeared about 1.2 s after its live timer appeared and suggested thanks in Hebrew. None of these timings measures time to a correct, stable translation. They cannot be compared directly with the local model’s finish delays.

#### Gemini Transcribe Live 1

Google requested fresh account verification before testing. No live result is available yet. The Gemini Transcribe 1 results below used completed files.

**Next live check.** Give the reviewer short phrases as the words settle. Try a parallel Yiddish specialist on Paltiel’s 6.66–8.30 s idiom without losing the surrounding English. Measure from each spoken phrase ending to a correct, stable translation on screen. Count omissions separately so a fast recognizer gets no advantage for skipping a difficult expression. Add the free Gemini live model once access is available.

### Automatic language switches and screen rehearsal

**December 22, 2026 · Private pilot.** [Detect switches](./README.md#try-automatic-language-detection) can now choose between Whisper Base for English or Hebrew and the Yiddish specialist for sustained Yiddish. The reviewer starts with a language, checks the suggested intervals and confirms the text. The [screen preview](./README.md#rehearse-the-listener-screen) replays confirmed captions only.

| Test | Result | Consequence for the listener |
| --- | --- | --- |
| English → Yiddish → Hebrew | We joined 10 seconds of Tanya, 12 seconds of Braun and 9.18 seconds of Zeira. The joins were at 10 and 22 seconds. The detector estimated 10.75 and 24.75. Enough audio for each decision arrived at 15 and 29 seconds. | The order was right. The decisions required 5 and 7 seconds of additional speech. Part of each new language went to the previous model. This test changes speakers at each join. |
| Paltiel, one speaker | The detector flagged 6.25–8.25 seconds around the Yiddish idiom at 6.66–8.30. It flagged six intervals in total. | Replay the idiom, select Yiddish and refine the boundaries. A short switch does not automatically change models. |
| Tanya 36, one speaker | The detector flagged 100.25–103.75 seconds around a Hebrew quotation. It flagged nine intervals in total. On the isolated 100.20–104.20 cut, it scored Yiddish above 0.99. | Check Loshon Kodesh by ear. A high score is no guarantee of the language or the wording. |

The detector received the starting language but no switch timestamps or expected words. The original four clips yielded 379 overlapping two-second windows at half-second intervals. In 165 windows a language outside the three won. Some alerts were false. These trials cannot establish recall or accuracy on new speakers. Only Zeira was recorded at the target event.

We used [VoxLingua107 ECAPA int8](https://huggingface.co/krut42/voice-lid-ecapa-voxlingua107) with the revision, digest and thresholds in [the detector](./dist/language.mjs). Local ONNX Runtime 1.21.0 on two CPU threads took a median 40.6 ms and 95th percentile 54.9 ms per window after loading. We also ran the browser worker with locally served model assets. Those timings exclude transcription, translation, review and display.

**Speed and meaning.** On the 31.18-second joined clip, the routed browser transcription alone took 208 seconds including setup. This trial used headless Chromium, one CPU worker at a time, local model files, one pasted comparison column and a separate detector scan. The Yiddish specialist repeated a phrase near the transition and still missed 119. The Hebrew pass missed the Rebbe. Neither translated captions nor human review were timed. The current browser comparison cannot keep pace on this machine.

**Why keep the delay?** With five consecutive high scores instead of seven, the tracker switched to Yiddish at 101.25 seconds in the Tanya recording and stayed there through the end. With seven, the quotation was sent for review. This choice uses the development clips. It needs independent evaluation.

**Live priority.** Run a fast multilingual recognizer continuously while the detector checks recent speech in parallel. Compare that design with waiting for a specialist at every switch. Use one authorized audio feed and time-stamped captions for both the hall and online viewers. [The live plan](./ARCHITECTURE.md#3-proposed-live-captions-for-770) separates room delay from video synchronization.

### Recorded speech

We ran the same [four excerpts used for Sofer](#what-we-learned-from-sofer) through Gemini Transcribe 1 in Google AI Studio and Gladia Solaria-1 in the recorded-file dashboard. Only Rabbi Zeira’s 9.18 seconds came from the 770 event. We checked selected phrases against the earlier listening notes. The available references were incomplete, so we have no new word error rates. See the [separate live replays](#normal-speed-streaming-comparison) for streaming results.

| What the listener needs to hear | Gemini Transcribe 1 | Gladia Solaria-1 |
| --- | --- | --- |
| **Zeira · Hebrew** — והרבי בראשנו, “with the Rebbe leading us” | Heard Yerushalayim but dropped the Rebbe, even with הרבי as a hint. | Missed the Rebbe. Both English and Yiddish translations carried the error forward. Solaria-3 also missed it on this clip. |
| **Braun · Yiddish** — the Rebbe’s kapitel, daily recitation, connection to the Rebbe and קי״ט (119) | Kept much of the message but switched some Yiddish into Hebrew and got the number wrong, even with hints. | Identified Yiddish but produced mostly phonetic text with no clear 119. |
| **Paltiel · mixed speech** — שפילט זיך נישט ארום, “he doesn’t fool around” | Gave a useful English draft. Hints helped with Hei Teves and Yom Tov. It skipped the idiom and changed Monday and Thursday to “every month.” | Rendered the idiom as “he plays his own game.” Selecting all three languages produced the same 47 segments as automatic detection, all labeled English. |
| **Tanya 36 · English and Loshon Kodesh** — דירה בתחתונים | Kept the English explanation. Hints helped with B’Tachtonim and Nefesh HaBehamis. Much of the Hebrew quotation was missing. | Kept the explanation but lost parts of the quotation, garbled the Alter Rebbe’s name and confused hisgalus (revelation) with galus (exile). |

**Local Yiddish comparison.** On Braun’s 12 seconds, 3Yiddish Whisper Turbo, Omnilingual and Frontier v4 all caught the kapitel and the connection to the Rebbe. None gave an unambiguous 119. Frontier v4’s direct English was clearer on this excerpt than seven separate transcription and translation combinations. When given clean typed Yiddish, Frontier v4 recovered 119 but rendered Dirah b’Tachtonim as “a basement” on a separate sentence. On Paltiel, Whisper Turbo and Omnilingual caught the idiom but garbled nearby English. Whisper Turbo covered only the first 19.78 seconds of that talk.

**Remaining limits.** ElevenLabs Scribe v3 returned processing errors on the Braun and Zeira submissions, so there was no transcript to score. Gladia’s Zeira job took 70 seconds including two translations. That file-processing time tells us little about the delay a live listener would experience.

### Translation and glossary checks

We translated each of 12 constructed sentences into the other two languages, giving 24 cases across all six directions. We ran the lab’s NLLB-200 distilled 600M and M2M-100 418M with the [glossary](./GLOSSARY.md) (version `2026-12-22.1`) off and on.

- **Dirah b’Tachtonim.** Across six translations of three clean sentences, each model preserved the project’s exact term **0/6 with protection off and 6/6 with it on**. Both used “underwear” in English without protection. The lab inserts the protected wording directly, so this measures term preservation only. A separate explanation can clarify the meaning — making a dwelling for Hashem here in this physical world.
- **Context.** Google Translate on the web gave “underwear” for the isolated Yiddish sentence and “a dwelling place in the lower realms” when given four sentences together. This was one web experiment. The Google Cloud Translation API remains untested.
- **Failures to catch.** On the Tanya audio, Omnilingual joined a word to דירה and omitted a ו in בתחתונים. Either change blocked the glossary match. On clean text, NLLB changed “every day” to “every Sunday” even with 119 in digits and protection enabled. Reviewers need to check the full sentence, including names, numbers, timing and negation.

### Reviewing language switches

**December 22, 2026 · Follow-up on the four pilot excerpts.** Use manual language cues and check the audio before approving captions. The strongest result was a 1.64-second Yiddish switch. The same approach failed to rescue several other phrases.

| Recording | What the new local replay established | What to review |
| --- | --- | --- |
| Paltiel | Tiny and Base missed the idiom in the English-led talk. On 6.66–8.30 seconds of the cut, Base with Yiddish selected still missed it. The Yiddish specialist returned שפילט זיך נישט ארום on CPU. | In a separate browser replay of the first ten seconds, the specialist split ארום into א רום. The lab now recognizes that full isolated variant and asks for replay. Keep “doesn’t fool around” separate from a subject the speaker has already supplied. |
| Braun | The specialist captured the Rebbe’s kapitel, daily recitation and the connection. Neither the full 12 seconds nor the two ending cuts, 7.45–12.00 and 10.30–12.00, returned a clear 119. | Hold the number for a listener. The chapter formatter can preserve a number that exists in text. It cannot supply a missing number. |
| Zeira | Base still missed the reference to the Rebbe when the passage was isolated at 4.10–5.95 seconds. | Confirm the hesitation, name and wording by ear. Never complete בראשנו from context. |
| Tanya 36 | Base retained part of the English explanation. A Hebrew pass at 100.20–104.20 seconds still lost the wording of the quotation. | Check the actual words and any missing prefix. Keep a quotation distinct from the speaker’s gloss. |

**Text comparison.** The [24 new text cases](./tests/pilot-cases.json) cover all six directions. These are targeted examples used in development, distinct from the earlier 12-sentence comparison above. Nineteen have a fixed caption. The numbers count exact matches including spelling and punctuation. A different wording can also be faithful.

| Local model | No protection | Previous glossary 2026-12-22.1 | Revised glossary 2026-12-22.2 |
| --- | ---: | ---: | ---: |
| NLLB-200 distilled 600M | 1/19 | 5/19 | 19/19 |
| M2M-100 418M | 0/19 | 4/19 | 19/19 |

Protected captions are supplied directly by the lab. This measures the phrase rules only. Both engines rendered והרבי בראשנו literally without protection. Both now give “With the Rebbe leading us” when that full expression appears. Neither model learned to hear a missing name.

Five rows have no fixed answer. Three check that the rules do not insert the Rebbe into בראשנו or add a negation to ער שפילט זיך ארום. The other two translate a full sentence about Monday, Thursday and Yom Tov. Both engines retained the marked expressions. M2M still mishandled the connecting words, including an extra article in Hebrew and a conjunction in place of the Yiddish verb. Review the whole sentence before confirming.

<details>
<summary>Reproduction and limits</summary>

- All four mono 16 kHz WAVs matched the previous checksums. All offsets in this section are relative to the cut files. Only the Zeira clip comes from the target 770 event. No audio, full model transcripts or private review exports belong in the repository.
- We tested the existing Tiny and Base q8 models locally on the four excerpts with the app’s windowing and dominant languages. We tried the marked subranges above separately. The Yiddish specialist used q4 weights at revision `1301edc0614b218ba4c16010add48210afa918eb`. The local Node trials used Transformers.js 3.8.1, CPU, greedy transcription and a 224-token ceiling. We did not supply expected words or numbers.
- On a ten-second cut in headless Chromium, Whisper Base processed the two English spans and the specialist processed the Yiddish interval. Runtime and model files were served from local copies. The combined run took about 140 seconds including setup. The English also contained errors. This is a file test on one machine. It gives no live latency or accuracy estimate.
- For translation, compare the same source and target on [the earlier revision](https://github.com/ch0ss1d/770-live-translation/commit/a42c05187413af0e949cca10ed225bd8f0c3fc62) and this revision. We used Transformers.js 3.8.1 on CPU with q8, greedy decoding, a 210-token ceiling and the lab’s language codes. The NLLB revision was `261c31d1a5732c67cdd16d80e8d6088507c7ccea`. The M2M revision was `9c374f0b7aca709787cea97b047bfbbd1559d177`. The two runs had identical raw outputs for every input on the same model. The JSON lists the input language, text and target captions. Null denotes a manual check.
- `npm test` exercises the phrase rules, counterexamples, reviewer selection and timing without weights. The [review instructions](./README.md#review-a-switch-without-losing-the-surrounding-talk) explain the audio workflow. A fluent reviewer still needs to check the captions on independent recordings.

</details>

## What we learned from Sofer

We tested **four recorded excerpts totaling 3 minutes 16 seconds** in the [Sofer web app](https://www.sofer.ai/). We translated each unedited transcript into the other two languages, for **eight translations**. Only the first excerpt comes from the Hey Teves 5787 farbrengen at 770. The other recordings let us test specific expressions in different settings.

| Excerpt and source time | What Sofer heard | What happened in translation |
| --- | --- | --- |
| [Rabbi Liraz Zeira · HaGeula](https://www.hageula.com/sevenseventy/hadasot/28414.htm) · Hebrew · 0:04.40–0:13.58 | It caught the travel plans and Yerushalayim. It replaced **והרבי בראשנו** (with the Rebbe leading us) with a reference to heavenly clouds. | Both English and Yiddish carried the error forward. The translator had already lost the reference to the Rebbe. |
| [Rabbi Yosef Yeshaya Braun · AskTheRav recording 29](https://asktherav.com/voice-recordings-about-the-coronavirus/) · Yiddish · 2020 · 0:00–0:12 | It recognized the Rebbe’s kapitel, **מדי יום ביומו**, the idea of connecting to the Rebbe and **קי״ט**. The earlier ivrit.ai Yiddish runs missed the chapter number. | English and Hebrew kept both the connection to the Rebbe and the reference to Tehillim 119. |
| [Rabbi Yossi Paltiel · Hei Teves](https://insidechassidus.org/hei-5-teves-sicha) · English, Yiddish and Loshon Kodesh · 5:36.90–6:36.25 | It caught the switch to **שפילט זיך נישט ארום** and the joke that every Monday and Thursday is a Yom Tov. | Yiddish kept the idiom. The Hebrew translated “plays” literally and missed “doesn’t fool around.” In this context the Rebbe takes things seriously. A natural caption would be **הוא לא משחק משחקים**. |
| [Tanya, chapter 36 · Torah Recordings](https://www.torahrecordings.com/tanya/003/036) · English and Loshon Kodesh · 3:00.66–4:56.50 | It recognized **דירה בתחתונים**. The speaker also explained the phrase. A hesitation near **מודעת** left the opening quotation imperfect. | Hebrew and Yiddish preserved the expression and the sense of making a dwelling for Hashem here in the physical world. Test it again without the explanation. |

**Why this matters.** A glossary may help with an idiom the system heard correctly. It cannot reliably reconstruct a missing name. If the audio is unclear, flag the phrase for replay instead of guessing from the topic.

<details>
<summary>Test setup and limits</summary>

- The December 21 runs used 16 kHz mono WAV files. We manually chose Hebrew, Yiddish (Beta), or English. The two English-led runs used hybrid formatting with Ashkenazi pronunciation. Translation styles were Learning English, Sefer Hebrew and Torah Yiddish. No custom lab glossary was supplied. The app did not identify the underlying model versions.
- The times in the table are offsets into the linked source recordings. For the mixed talk we used the first audio file and checked the timing by ear.
- The Hebrew file matches the December 19 WAV byte for byte. We scored it against the same 16-word listening reference. For Yiddish, we reused the first 12 seconds of the earlier AskTheRav test. Only part of that earlier reference was available for this comparison, so we checked key phrases and did not compute a new word error rate. The two longer excerpts received qualitative checks.
- These were personal, free website tests outside the deployed lab. They did not test automatic language selection, API transcription, streaming, or sustained performance. Two English-led talks with embedded Hebrew or Yiddish are a limited test of translation into those languages. We still need an independent assessment in each of the six directions.
- The [free plan terms](https://app.sofer.ai/terms) limit transcript use to personal use. [Ordinary website uploads may be used for training](https://app.sofer.ai/privacy). Keep recordings, private result links and account information out of the repository. Verify permissions for each intended use before expanding the pilot.

</details>

## What nine seconds of speech taught us

At [49:16 in the Hey Teves 5787 farbrengen](https://www.youtube.com/watch?v=GSOyUhWcYZg&t=2956s), Rabbi Liraz Zeira hopes his travel plans will be canceled. He hopes everyone will go together to Yerushalayim, **והרבי בראשנו** — *with the Rebbe leading us*.

We matched the YouTube passage to a [second recording of the same speech](https://www.hageula.com/sevenseventy/hadasot/28414.htm) and used that recording for the audio test. The [event report](https://anash.org/thousands-celebrate-40-years-of-didan-notzach-at-770-farbrengen/) gives the wider context.

| Experiment | What happened | What to test next |
| --- | --- | --- |
| Give Whisper Tiny and Whisper Base the same audio | Both missed the references to the Rebbe and Yerushalayim. | See the [larger model comparison](#which-models-should-we-try-first) below. |
| Give M2M-100 and NLLB-200 the same corrected Hebrew | Both English translations put the rabbi “in our head” or “in our heads.” | Supply the preceding sentences and a reviewed explanation of the phrase. |

This example separates **hearing the words** from **understanding them**. Improving transcription alone would leave the second error in place. One short clip cannot tell us which model will work best across 770.

## How the proposed system would work

```mermaid
flowchart TD
    A["Authorized audio from 770"] --> B["Detect language changes and mark time"]
    B --> C["Hebrew speech model"]
    B --> D["Yiddish speech model"]
    B --> E["English or multilingual speech model"]
    C --> F["Time-aligned transcript"]
    D --> F
    E --> F
    F --> G["Choose relevant context"]
    H["Reviewed Chabad terms and sources"] --> G
    I["Previous sentences"] --> G
    G --> J["Translate into the other two languages"]
    J --> K["Synchronized captions in all three languages"]
```

For example, a Yiddish speaker would produce a Yiddish transcript alongside English and Hebrew captions. Each speech or translation engine would use a common interface so we can switch providers and keep the same glossary, corrections, and evaluation process.

**Today**, the private lab compares recordings in a browser. A reviewer chooses a starting language, optionally detects changes and translates to one target at a time. Continuous live captions and spoken interpretation remain future work.

## Which models should we try first?

### Hebrew comparison · December 19 and 21, 2026

**Start with ivrit.ai Hebrew Whisper Large V3 for accuracy testing and Zipformer2 for live caption timing.** The full ivrit.ai model got the travel plans and Yerushalayim right. It dropped **והרבי** and turned the second **לחיים** into **אחד**. The first error changes who is leading the journey. None of the Hebrew runs recovered the complete phrase **והרבי בראשנו**.

We ran eight Hebrew-capable models locally, rescored the two earlier browser results and added Sofer’s website result on December 21. Lower counts mean fewer word insertions, deletions or substitutions against the same 16-word Hebrew reference. A single utterance cannot predict accuracy on other speakers.

| Model and weights | Word edits | What stood out |
| --- | ---: | --- |
| [ivrit.ai Hebrew Whisper Large V3](https://huggingface.co/ivrit-ai/whisper-large-v3-ct2) | 2 | Preserved בראשנו but left out who was leading. |
| [Sofer web app](https://www.sofer.ai/) · Hebrew | 4 | Caught the travel plans and both toasts, but substituted clouds for the Rebbe. |
| [Parakeet TDT 0.6B v3 Hebrew](https://huggingface.co/krut42/voice-parakeet-he-int8) | 5 | Got the opening right. Decoded the complete file in about 0.94 seconds after loading. |
| [ivrit.ai Hebrew Whisper Large V3 Turbo](https://huggingface.co/ivrit-ai/whisper-large-v3-turbo-ct2) | 5 | Kept the travel plans but changed the key phrase to מעבר לראשינו. |
| [Zipformer2 66M Hebrew](https://huggingface.co/thewh1teagle/zipformer2-66m-streaming-he) | 6 | Displayed words early. Lost the closing toast. |
| [BuzzASR Hebrew](https://huggingface.co/BuzzASR/hebrew) | 8 | Merged words in the opening and garbled the ending. |
| [Whisper Large V3 Turbo](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo) | 9 | Kept the destination but changed the travel plans. |
| [Whisper Large V3](https://huggingface.co/Systran/faster-whisper-large-v3) | 10 | Recognized Yerushalayim but missed what the speaker hoped would happen. |
| [OzLabs Caspi 1.7B](https://huggingface.co/OzLabs/Caspi-1.7B) | 10 | Heard “phenomena” in place of “plans” and lost the toast. |
| [Whisper Base](https://huggingface.co/onnx-community/whisper-base) · earlier browser run | 15 | Missed the Rebbe and Yerushalayim. |
| [Whisper Tiny](https://huggingface.co/onnx-community/whisper-tiny) · earlier browser run | 16 | Repeated a fragment and missed both references. |

**Did a prompt help?** We reran both multilingual Whispers and both Hebrew ivrit.ai Whispers with a description of the Hey Teves farbrengen, then with added Chabad terms including הרבי. Neither prompt contained the target phrase. None restored it. On full ivrit.ai, edits rose from 2 to 3 and 4 respectively. Test real preceding speech next. Never silently insert the Rebbe’s name based on context alone.

**Can we show words live?** Zipformer2 produced its first partial caption after 1.58 and 1.71 seconds in two paced replays, both after receiving 1.5 seconds of audio. Parakeet’s processing time starts once the whole file is available. Neither number measures end-to-end translation delay.

**Wrong-language check on Hebrew audio.** We also ran [ivrit.ai Yiddish Whisper Large V3](https://huggingface.co/ivrit-ai/yi-whisper-large-v3-ct2) and [ivrit.ai Yiddish Whisper Turbo](https://huggingface.co/ivrit-ai/yi-whisper-large-v3-turbo) ([ONNX version tested](https://huggingface.co/YiddishTools/yi-whisper-large-v3-turbo-ONNX)) with Yiddish selected. This speech is entirely Hebrew, so those two runs only illustrate what can happen if the wrong language is selected. They are excluded from the table.

<details>
<summary>Audio, decoding and scoring details</summary>

- We reused the exact WAV cut from HaGeula’s recording from the original comparison. The equivalent YouTube moment is linked above. The cut starts 4.400 seconds into HaGeula’s `IMG_2767.mov` and lasts 9.180 seconds, with 146,880 samples of mono 16 kHz 16-bit PCM.
- WAV SHA-256 `b123b5a64c25b6bf1753adcf859db77b34a228e7e8bf088f39f3e99bf6afead3`. The repository contains no copy of the recording.
- The reference is a lightly cleaned listening transcript. It smooths a hesitation around בראשנו. A second fluent reviewer should independently check it before a larger study. We normalized Unicode, dropped combining marks, treated punctuation as spaces, split on whitespace and used word-level Levenshtein distance. Spelling differences count. The phrase check requires both words in sequence.
- We supplied no vocabulary hints for the scores in the table. We used CPU INT8, faster-whisper 1.2.1 and CTranslate2 4.9.4 for the four large Whisper comparisons, with Hebrew selected, beam size 5, temperature 0 and voice activity detection off. A separate beam-size-1 check also missed the phrase.
- Parakeet and Zipformer2 used sherpa-onnx 2.0.4, INT8 and greedy decoding. Zipformer2 received 100 ms chunks at playback speed with trailing silence to flush the decoder. BuzzASR and Caspi used Transformers 4.57.6 on CPU in BF16 with Hebrew selected and greedy decoding. BuzzASR used the model card’s repetition settings. Caspi used qwen-asr 0.0.6 with Hebrew enabled in the local language list.
- The December 19 runs used local inference. On December 21 we separately submitted the same short excerpt to Sofer’s website. The lab itself continues to process recordings on the user’s device.

</details>

### Yiddish comparison · December 19 and 21, 2026

On the earlier 12-second Rabbi Braun test, the full ivrit.ai Yiddish model and Turbo each needed 7 edits against a provisional 31-word reference without prompts. Turbo caught the idea of connecting to the Rebbe. The full model needed a vocabulary prompt to do so. Both missed 119. Sofer caught all three ideas on that excerpt — the Rebbe’s kapitel, the connection and the number. That makes Sofer worth testing first on new speakers. We cannot rank overall Yiddish accuracy from the phrase check alone.

### What to test next

**1. Build a fair comparison from 30–60 minutes of approved recordings.** Include several speakers per language, an actual Yiddish passage from 770, quiet and noisy sections, overlapping voices, niggunim and switches within a sentence. Include passages without references to the Rebbe. Reserve whole speakers for evaluation before writing glossary examples. Have two fluent reviewers familiar with Chabad usage settle the transcript, key phrases and acceptable meanings.

**2. Separate speech recognition from translation.** Use the same audio for every speech engine that supports the language. Track word edits by language, alternate Yiddish spellings, dropped words around switches and errors in names, numbers, negations, quotations and attribution. Count invented references even during silence or singing. Then compare translations in all six directions.

| Translation test | Input | What it reveals |
| --- | --- | --- |
| Text alone | The same human-checked transcript for every translator | Whether the translator understands the words and idioms |
| Added context | The same text plus preceding sentences, then a reviewed glossary where supported | Whether context helps or leads to invented details |
| Full pipeline | Each engine’s uncorrected transcript, translated into both target languages | Which recognition mistakes reach listeners |

Ask reviewers to score the meaning before they see the model name. Report the number of serious errors and the number of examples per direction. Keep a readable paraphrase separate from a word-for-word quotation. Test the phrase **דירה בתחתונים** with and without the speaker’s explanation.

**3. Replay at speaking speed before connecting a feed.** Send audio as it arrives, with no access to future sentences. Measure from the end of each spoken phrase to the first readable caption and to the final stable translation in each language. Report median and 95th-percentile delays, visible rewrites, missing captions and cost per hour. Compare one multilingual stream against a fast first pass followed by a specialist correction.

**Decision for a private pilot.** Start with a reviewer who can hold, correct or suppress a caption. Show an uncertainty marker if the words are unclear. Before trying unattended captions, require repeated full-length replays with new speakers and no unflagged changes to critical meaning. Have listeners verify that even delayed captions are useful. Continue to track failures at each event.

### Shortlist for the next comparison

| Candidate | Role | What to verify |
| --- | --- | --- |
| [Gladia Solaria-1](https://eu.docs.gladia.io/languages/supported-languages/) | Repeat the [live comparison](#normal-speed-streaming-comparison) with a parallel Yiddish specialist. | Check whether [code switching](https://docs.gladia.io/chapters/language/code-switching) misses short Yiddish phrases on new speakers. Confirm [data settings](https://www.gladia.io/security) and costs first. |
| [Gemini Transcribe 1](https://aistudio.google.com/prompts/new_chat?model=gemini-transcribe-1) | Compare English drafts on new speakers with and without vocabulary hints. | Score short Yiddish switches and Hebrew quotations separately. Check whether hints introduce words the speaker never said. |
| [3Yiddish Frontier v4](https://huggingface.co/TripleU613/3Yiddish-Frontier-v4) | Repeat the direct English and two-step comparison on unseen Yiddish speakers. | The model card lists a noncommercial license. The quantized model ran with memory-mapped weights on a shared CPU with 9.7 GiB of RAM. Direct English took about 464 seconds for 12 seconds of speech on that machine. |
| [Sofer API](https://docs.sofer.ai/api-reference/transcribe/create-transcription.md) | Compare file results with the website and investigate a second pass after the event. | The documented default for individual v1 submissions is 50 files per UTC hour. Five-second clips would require 720 files per hour. Confirm a streaming option with the provider before designing around it. |
| [Google Cloud Translation NMT](https://docs.cloud.google.com/translate/docs/languages) | Test the API separately from the public website across all three languages. Compare with Sofer, M2M-100, NLLB-200 and a language model given reviewed context. | Language coverage alone says little about Chassidic idioms. Test the same six directions blind. |

The comparison lab keeps its current on-device default. Test new providers through interchangeable adapters. For a hosted run, use only cleared audio with explicit consent, keep credentials server-side and confirm a free allowance or obtain approval before spending. Record the version, settings and whether each run used a file or a live stream.

<details>
<summary>Additional speech engines to consider after the first comparisons</summary>

| Candidate | Experiment | Current status |
| --- | --- | --- |
| [OpenAI GPT-Transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe) | Compare a file with real-time transcription. Measure the effect of domain prompts on names and quotations. | The model page lists no free API tier. |
| [Soniox STT v6](https://docs.soniox.com/stt/models) | Compare `stt-async-v6` and `stt-rt-v6` for English and Hebrew. Check [language coverage](https://docs.soniox.com/stt/concepts/supported-languages) before using Yiddish. | [App credits](https://soniox.com/soniox-app) do not establish access to the exact API model. [New API accounts do not receive free credits](https://soniox.com/blog/2025-10-27-free-credits-update-for-soniox-api). |
| [ElevenLabs Scribe v3](https://elevenlabs.io/docs/overview/capabilities/speech-to-text/) and [v3 Live](https://elevenlabs.io/realtime-speech-to-text) | Compare Hebrew and English in file and live modes. Check names and switches between languages. | Two file submissions returned errors. Live remains untested. Before retrying, confirm [upload rights](https://elevenlabs.io/terms-of-use) and [data settings](https://elevenlabs.io/docs/help-center/legal/is-my-data-used-to-improve-eleven-labs-ai-models). |

</details>

## Build a Chabad knowledge base

**December 22, 2026** · The [first trilingual glossary](./GLOSSARY.md) is searchable in the [lab](https://770translation.com/#glossary). Three Chabad.org glossaries informed the terms and their meanings. The explanations are original drafts for fluent review. The same [portable dictionary](./dist/glossary.json) powers term lookup and optional protection during translation. The December 21 runs above predate this version.

Next, have a fluent speaker review the meanings and existing protections. Check common Yiddish inflections such as רבי׳נס, joined words and spelling variants against the recordings. Test proposed matches on ordinary uses of ambiguous terms, honorifics and dates before expanding protection. Score preservation of meaning separately from spelling. Measure whether an improvement on a term introduces a new mistake in the surrounding sentence. The examples below also include phrases from recordings that still need contextual review.

A useful entry should include spelling and pronunciation variants, suggested wording in each language, examples, common mistakes, and a source a reviewer can check. The wording below is a starting point for review.

| Expression | Meaning in this context |
| --- | --- |
| דירה בתחתונים · Dirah b’Tachtonim | A dwelling for Hashem here in this physical world. See Tanya, chapter 36. |
| והרבי בראשנו | With the Rebbe leading us |
| שפילט זיך נישט ארום | He takes it seriously. A natural Hebrew rendering here is הוא לא משחק משחקים. |
| דעם רבי׳נס קאפיטל | The Rebbe’s chapter of Tehillim. Preserve the number the speaker gives. |
| התקשרות · Hiskashrus | A Chassid’s bond with the Rebbe |
| ביטול · Bittul | Setting aside one’s ego before Hashem |
| עבודה · Avodah | Divine service or the work of refining oneself, depending on context |
| פאַרברענגען · Farbrengen | A Chassidic gathering for learning, reflection, and encouragement |
| דידן נצח · Didan Notzach | “We prevailed.” On Hey Teves, this refers to the victory in the seforim case. |
| אתכפיא · Iskafya | Restraining a natural impulse in the service of Hashem |
| יחידות · Yechidus | In this setting, a private audience with the Rebbe |

With appropriate permissions, reviewers could draw on Tanya, Torah Ohr, Likkutei Torah, Likkutei Sichos, Sefer HaSichos, and transcribed farbrengens. A technique called **retrieval-augmented generation (RAG)** would look up relevant entries and pass them to the translator along with recent speech. A reviewer could correct an entry once and test the change across several models without retraining any of them.

The translator should preserve what the speaker actually said. If a listener needs a longer explanation of a term, show it separately from the caption.

## Turn corrections into useful examples

The local review workflow links each correction to a passage of the recording. The original model drafts remain available alongside the corrections in review exports. The next step is independent review of each passage and its translations.

| Field | Example from the pilot |
| --- | --- |
| Source | Hey Teves 5787, approximately 49:16–49:26 in the replay |
| Speaker and language | Rabbi Liraz Zeira, Hebrew |
| YouTube automatic caption | נורא בראשנו |
| Reviewed phrase | והרבי בראשנו |
| Translation error | “The Rabbi in our heads” |
| Suggested English | With the Rebbe leading us |
| Suggested Yiddish | מיטן רבי׳ן אין שפּיץ |
| Context | A hope for the Geulah and a shared journey to Yerushalayim |

Keep the original model output, model version, review status, and permission to use the recording. Saving a private review and contributing an example for training should be separate choices. The current lab keeps recordings on the device and does not train on corrections.

## When would fine-tuning be worthwhile?

These are planning milestones. The amount of audio needed will depend on speaker diversity, recording quality, and the errors we want to correct.

| Reviewed audio | Proposed experiment |
| --- | --- |
| 30–60 minutes | Establish a baseline across languages, speakers, room noise, and language switches. |
| 5–10 hours | Try a small fine-tuning experiment if the same errors persist across speakers. |
| 25–50 hours | Compare a farbrengen-specific speech model against the best existing model. |
| 100+ hours | Check whether gains hold across a wider range of speakers, accents, and recording conditions. |

Reserve entire talks and speakers for testing from the beginning. Keep them out of training and glossary development. Measure transcription errors, correct rendering of names and Chassidic expressions, translation fidelity, delay, and cost per hour.

**How we decide**

Fine-tune speech recognition if recurring errors persist in the audio-to-text step. If a correct transcript still produces bad translations, improve the context and translation step first. Adopt a specialized model only if it improves results on previously unseen speakers and meets the live project's delay and cost targets.

## Roadmap

1. **Complete** — Private comparison lab, [automatic switch pilot and caption rehearsal](#automatic-language-switches-and-screen-rehearsal), early Hebrew and Yiddish comparisons, four-clip trials with Sofer, Gemini and Gladia, [local speech tests and glossary checks in all six translation directions](#december-22-results), and [MAI context and source-name checks](#december-23-results).
2. **Next** — Keep the four excerpts for repeat checks. Have fluent reviewers time-align a separate 30–60 minute set with new speakers and a cleared Yiddish passage from 770. Score meaning in all six directions and measure time to stable translations during replay at speaking speed.
3. **In review** — Test the [timed correction and hold workflow](#reviewing-language-switches) with fluent speakers. A private review grants no permission for training.
4. Test topic-specific glossary lists and overlapping audio windows on new speakers. Check for invented citations, partial matches to unrelated hints and lost negations. Fine-tune only if specific errors persist and the new model improves the independent evaluation.
5. Pilot supervised captions on a permitted feed from 770. Use the results to decide whether unattended captions are appropriate.
6. Evaluate spoken translation once listeners can reliably follow the text.

The most useful contribution right now is a short, permission-cleared recording with a fluent speaker’s transcript and translation. A passage where the speaker switches languages or quotes a maamar would be particularly valuable.

[Current architecture](./ARCHITECTURE.md) · [How to use the lab](./README.md)
