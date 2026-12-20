# 770 Translation · Should we train our own AI model?

**Recommendation — start with existing models and build a collection of reviewed farbrengen recordings.** If the best available models still make predictable mistakes on new speakers, we can fine-tune one of them using examples we have permission to use. Training a model from scratch is unnecessary at this stage.

The goal is to let someone follow a farbrengen at 770 in English, Hebrew, or Yiddish, even when a speaker switches languages mid-sentence. The captions should preserve the speaker’s meaning, including the references a Chabad audience would understand.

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

**Today**, the private lab compares recordings in a browser. A reviewer chooses a source language and one translation target at a time. Automatic language switching, continuous live captions, and spoken interpretation are future work.

## Which models should we try first?

### Same-clip comparison · December 19, 2026

**Start with ivrit.ai Hebrew Whisper Large V3 for accuracy testing and Zipformer2 for live caption timing.** The full ivrit.ai model got the travel plans and Yerushalayim right. It dropped **והרבי** and turned the second **לחיים** into **אחד**. The first error changes who is leading the journey. None of the Hebrew runs recovered the complete phrase **והרבי בראשנו**.

We ran eight Hebrew-capable models locally and rescored the two earlier browser results. The two Yiddish tests are discussed separately below. Lower counts mean fewer word insertions, deletions or substitutions against the same 16-word Hebrew reference. A single utterance cannot predict accuracy on other speakers.

| Model and weights | Word edits | What stood out |
| --- | ---: | --- |
| [ivrit.ai Hebrew Whisper Large V3](https://huggingface.co/ivrit-ai/whisper-large-v3-ct2) | 2 | Preserved בראשנו but left out who was leading. |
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

**Yiddish still needs its own test.** We also ran [ivrit.ai Yiddish Whisper Large V3](https://huggingface.co/ivrit-ai/yi-whisper-large-v3-ct2) and [ivrit.ai Yiddish Whisper Turbo](https://huggingface.co/ivrit-ai/yi-whisper-large-v3-turbo) ([ONNX version tested](https://huggingface.co/YiddishTools/yi-whisper-large-v3-turbo-ONNX)) with Yiddish selected. This speech is entirely Hebrew, so those two runs only illustrate what can happen if the wrong language is selected. They are excluded from the table.

<details>
<summary>Audio, decoding and scoring details</summary>

- We reused the exact WAV cut from HaGeula’s recording from the original comparison. The equivalent YouTube moment is linked above. The cut starts 4.400 seconds into HaGeula’s `IMG_2767.mov` and lasts 9.180 seconds, with 146,880 samples of mono 16 kHz 16-bit PCM.
- WAV SHA-256 `b123b5a64c25b6bf1753adcf859db77b34a228e7e8bf088f39f3e99bf6afead3`. The repository contains no copy of the recording.
- The reference is a lightly cleaned listening transcript. It smooths a hesitation around בראשנו. A second fluent reviewer should independently check it before a larger study. We normalized Unicode, dropped combining marks, treated punctuation as spaces, split on whitespace and used word-level Levenshtein distance. Spelling differences count. The phrase check requires both words in sequence.
- The table uses no vocabulary hints. We used CPU INT8, faster-whisper 1.2.1 and CTranslate2 4.9.4 for the four large Whisper comparisons, with Hebrew selected, beam size 5, temperature 0 and voice activity detection off. A separate beam-size-1 check also missed the phrase.
- Parakeet and Zipformer2 used sherpa-onnx 2.0.4, INT8 and greedy decoding. Zipformer2 received 100 ms chunks at playback speed with trailing silence to flush the decoder. BuzzASR and Caspi used Transformers 4.57.6 on CPU in BF16 with Hebrew selected and greedy decoding. BuzzASR used the model card’s repetition settings. Caspi used qwen-asr 0.0.6 with Hebrew enabled in the local language list.
- These were offline experiments outside the deployed lab. No hosted speech service received the audio. No paid service was enabled.

</details>

### What to test next

1. **Hebrew.** Keep the full ivrit.ai model as the reference for the next comparison. Test a fast first caption from Zipformer2 or Parakeet followed by a second pass over the completed sentence. Track the time to the first words and to the final correction separately. Count changes a viewer has to reread.
2. **Yiddish.** Start with a fluent speaker’s transcript of a real Yiddish passage containing Loshon Kodesh. Compare the two ivrit.ai variants with Sofer’s Yiddish beta and 3Yiddish. Score both Yiddish spelling and whether important names and expressions survive. Include speech with no mention of the Rebbe to catch invented mentions.
3. **Language changes.** Choose examples of Hebrew inside Yiddish and English inside Hebrew. Compare a single multilingual model with switching between specialists. Check for dropped words at each boundary. Keep timestamps and the unedited output from each engine.
4. **Translation.** Give each translator the same corrected transcript, first alone, then with the same reviewed glossary and preceding sentences. Have fluent reviewers rate the results without model names. Compare direct Yiddish-to-English speech translation separately against the two-step approach.

### Models still to test

These candidates have yet to produce a result on this recording. The lab’s normal upload stays on the device. For a hosted comparison, require a recording cleared for the provider’s terms, explicit consent to send it, and a verified free allowance or approval for any spend. Keep credentials server-side. Record the actual model ID and whether the run used a file or a stream.

| Candidate | Experiment | Why it did not run in this round |
| --- | --- | --- |
| [Sofer.ai](https://www.sofer.ai/) · [v1 API](https://docs.sofer.ai/api-reference/transcribe/create-transcription.md) | First Torah-specific comparison. Does it hear the Rebbe and preserve Hebrew quotations inside Yiddish? Check the Yiddish beta separately. | The app offers five free transcripts a month. No connected account here. [Ordinary uploads may be used for training](https://app.sofer.ai/privacy). The API is priced separately. |
| [Gladia Solaria-1](https://eu.docs.gladia.io/languages/supported-languages/) | Test English, Hebrew and Yiddish code-switching on a deployment that serves Solaria-1. Verify the model on each run. | [Starter credits](https://www.gladia.io/pricing) require an account. Confirm [training settings](https://www.gladia.io/security) before use. |
| [3Yiddish Frontier v4](https://huggingface.co/TripleU613/3Yiddish-Frontier-v4) | Compare Heimish Yiddish transcription and direct speech-to-English translation. | This CPU environment had 9.7 GiB of RAM and no GPU. The model card recommends about 12 GiB or more for CPU use. Check the noncommercial license before deployment. |
| [OpenAI GPT-Transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe) | Compare a file with real-time transcription. Measure the effect of domain prompts on names and quotations. | The model page lists no free API tier. |
| [Soniox STT v6](https://docs.soniox.com/stt/models) | Compare `stt-async-v6` and `stt-rt-v6` for English and Hebrew. Check [language coverage](https://docs.soniox.com/stt/concepts/supported-languages) before using Yiddish. | [App credits](https://soniox.com/soniox-app) do not establish access to the exact API model. [New API accounts do not receive free credits](https://soniox.com/blog/2025-10-27-free-credits-update-for-soniox-api). |
| [ElevenLabs Scribe v3](https://elevenlabs.io/docs/overview/capabilities/speech-to-text/) and [v3 Live](https://elevenlabs.io/realtime-speech-to-text) | Compare Hebrew and English in file and live modes. Check names and switches between languages. | No verified free run of the exact model with the necessary [upload rights](https://elevenlabs.io/terms-of-use) and [data settings](https://elevenlabs.io/docs/help-center/legal/is-my-data-used-to-improve-eleven-labs-ai-models). |

## Build a Chabad knowledge base

A useful entry should include spelling and pronunciation variants, suggested wording in each language, examples, common mistakes, and a source a reviewer can check. The wording below is a starting point for review.

| Expression | Meaning in this context |
| --- | --- |
| דירה בתחתונים · Dirah b’Tachtonim | A dwelling for Hashem here in this physical world. See Tanya, chapter 36. |
| והרבי בראשנו | With the Rebbe leading us |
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

The next feature should let a reviewer replay a passage, correct the transcript, and approve translations. Each saved example should link the correction to its exact audio segment.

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

1. **Complete** — Build a private lab for side-by-side comparisons of recorded passages.
2. **In progress** — The first Hebrew comparison is complete. Next, collect a reviewed Yiddish passage and a passage with language changes, then expand to 30–60 minutes across speakers and languages.
3. Add an opt-in correction workflow with time-aligned examples and separate training permissions.
4. Build the Chabad glossary and test retrieval of relevant source material.
5. Fine-tune a model if the benchmark shows a clear need and repeat the independent evaluation.
6. Pilot live captions with a permitted feed from 770.
7. Evaluate spoken translation after the captions are reliable.

The most useful contribution right now is a short, permission-cleared recording with a fluent speaker’s transcript and translation. A passage where the speaker switches languages or quotes a maamar would be particularly valuable.

[Current architecture](./ARCHITECTURE.md) · [How to use the lab](./README.md)
