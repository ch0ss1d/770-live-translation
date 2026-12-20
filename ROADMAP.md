# 770 Translation · Should we train our own AI model?

**Recommendation — start with existing models and build a collection of reviewed farbrengen recordings.** If the best available models still make predictable mistakes on new speakers, we can fine-tune one of them using examples we have permission to use. Training a model from scratch is unnecessary at this stage.

The goal is to let someone follow a farbrengen at 770 in English, Hebrew, or Yiddish, even when a speaker switches languages mid-sentence. The captions should preserve the speaker’s meaning, including the references a Chabad audience would understand.

## What nine seconds of speech taught us

At [49:16 in the Hey Teves 5787 farbrengen](https://www.youtube.com/watch?v=GSOyUhWcYZg&t=2956s), Rabbi Liraz Zeira hopes his travel plans will be canceled. He hopes everyone will go together to Yerushalayim, **והרבי בראשנו** — *with the Rebbe leading us*.

We matched the YouTube passage to a [second recording of the same speech](https://www.hageula.com/sevenseventy/hadasot/28414.htm) and used that recording for the audio test. The [event report](https://anash.org/thousands-celebrate-40-years-of-didan-notzach-at-770-farbrengen/) gives the wider context.

| Experiment | What happened | What to test next |
| --- | --- | --- |
| Give Whisper Tiny and Whisper Base the same audio | Both missed the references to the Rebbe and Yerushalayim. | Try larger multilingual and language-specific speech models. |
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

| Candidate | Question to answer |
| --- | --- |
| [Whisper Large V3](https://huggingface.co/openai/whisper-large-v3) | How well does a larger multilingual model handle mixed-language speech? |
| [ivrit.ai Hebrew Whisper Large V3](https://huggingface.co/ivrit-ai/whisper-large-v3) | Does Hebrew specialization help with accents, names, and Torah quotations? |
| [ivrit.ai Yiddish Whisper Large V3](https://huggingface.co/ivrit-ai/yi-whisper-large-v3) | How well does it handle Chassidic Yiddish and embedded Loshon Kodesh? |
| [ivrit.ai Yiddish Whisper Turbo](https://huggingface.co/ivrit-ai/yi-whisper-large-v3-turbo) | How much faster is it, and which words does it lose? |

For translation, compare instruction-following models on identical, corrected transcripts. Run each passage first without extra context, then with the same glossary entries and preceding sentences. Give reviewers the outputs without model names so they can judge the wording on its merits.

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
2. **Next** — Benchmark stronger speech and translation engines on 30–60 minutes of reviewed audio.
3. Add an opt-in correction workflow with time-aligned examples and separate training permissions.
4. Build the Chabad glossary and test retrieval of relevant source material.
5. Fine-tune a model if the benchmark shows a clear need and repeat the independent evaluation.
6. Pilot live captions with a permitted feed from 770.
7. Evaluate spoken translation after the captions are reliable.

The most useful contribution right now is a short, permission-cleared recording with a fluent speaker’s transcript and translation. A passage where the speaker switches languages or quotes a maamar would be particularly valuable.

[Current architecture](./ARCHITECTURE.md) · [How to use the lab](./README.md)
