# 770 Translation architecture

**Current milestone · Private recording comparison**  
[Open the lab](https://770translation.com) · [Run or deploy the app](./README.md)

One person can review the same passage side by side in English, Hebrew, or Yiddish. The app supports two separate experiments. First, compare what two engines heard. Then give two translators the same corrected transcript to see how well they conveyed the meaning. This keeps a speech recognition error from being mistaken for a translation error.

## 1. How the private site is delivered

```mermaid
flowchart TD
  G["GitHub repo · main"] -->|Push| B["Cloudflare Workers Builds"]
  B -->|Test and build, then deploy| W["770translation.com · Cloudflare Worker"]
  U["Owner's browser"] -->|Open site| W
  W -->|If signed out| A["Owner-only ChatGPT sign-in site"]
  A -->|Signed form via browser| W
  W -->|After verification| L["Farbrengen Lab in the browser"]
```

- The production Worker is **farbrengen-lab-770**. The GitHub app watches the repository root on main. Its commands are `npm run build` and `npm run deploy`. The domain stays attached to the same Worker across releases.
- The Worker checks the domain and verifies the session before returning the HTML, scripts, sample recording or other assets. The build embeds only an explicit list of files. No public static bucket, preview URL or workers.dev URL is needed.
- The separate private sign-in site restricts access to the owner. It signs a time-limited form with a private key. The Worker uses the public key to verify the form, then sets a secure, host-only, HttpOnly cookie for up to four hours. The sign-in site does not receive the recording. The login step does not run ChatGPT on the speech.
- The gateway is deployed separately from the app. Updating its source in GitHub alone will not publish it. Keep the private key on the sign-in service, keep owner-only access there, and coordinate key rotation with the Worker’s public verification key.

## 2. How a recording becomes a comparison

```mermaid
flowchart TD
  F["Local recording or synthetic sample"] --> S["Choose language and clip · 16 kHz mono"]
  S --> R["Two speech engines · same time ranges"]
  R --> T["Listen, compare and correct one transcript"]
  P["Typed or pasted transcript"] --> T
  T --> G["Select target and optional Chabad glossary"]
  G --> M["M2M-100 and NLLB-200 · same text"]
  M --> V["Compare wording, vote and take notes"]
  V --> E["Download JSON, CSV or text"]
```

These operations run in the browser. The app runs the engines sequentially in separate web workers to conserve memory. Their results appear side by side. The interface allows pasting an outside result in either column. A reviewer can mark transitions in the recording, keep a corrected line alongside both outputs, hold an uncertain passage and export confirmed timed captions. A review can be exported after transcription alone.

| Stage | Current choices | How to extend |
| --- | --- | --- |
| Input | Local browser-decodable audio or video, up to 100 MB | Add another input that produces ordered, timed audio samples |
| Speech recognition | Whisper Tiny, Whisper Base, Yiddish Whisper, Base + Yiddish on detected or marked passages, pasted output | Add the model to the registry and implement the same segment-to-text interface |
| Terminology | [Shared glossary](./GLOSSARY.md) with English, Hebrew and Yiddish explanations. The comparison can protect selected forms or show them for review. | Have fluent reviewers confirm meanings and variants on new speakers. |
| Translation | M2M-100, NLLB-200, pasted output | Map language codes inside the adapter and emit one result per segment |
| Evaluation | Bounded replay, wording checks, corrections, hold and confirmation, caption preview, WebVTT and review exports | Compare against human references and track errors by language and term |

**Example.** If a speaker says “Dirah b’Tachtonim,” a correct transcript should preserve דירה בתחתונים. In Chassidus the expression refers to making a home for Hashem in this lower, physical world. The glossary keeps the phrase intact. The longest matching phrase wins. A context-sensitive form such as עבודה stays in its sentence. A longer expression such as עבודה שבלב can be protected independently. Only short caption forms enter the translation. The explanations and source links stay in the review interface. It cannot recover an expression the speech model missed. Protecting terms splits the surrounding text into fragments and can affect grammar. Compare both glossary settings and have a knowledgeable speaker review the results.

### Optional language detection

The browser loads [krut42’s ONNX conversion of SpeechBrain VoxLingua107](https://huggingface.co/krut42/voice-lid-ecapa-voxlingua107) only when requested. The worker checks the pinned weights against a SHA-256 digest, runs ONNX Runtime Web 1.22.0 on 16 kHz mono samples and returns timing metadata. All 107 classes keep their original probability mass. English, Hebrew and Yiddish scores are never scaled up to force a winner.

The detector examines two seconds of sound every half second. A run of seven consecutive windows with a new language score of at least 0.8 triggers a switch. Silence and weak evidence interrupt the run. The estimated start and the time the decision became possible are separate fields. Two or more shorter indications, including a split between Hebrew and Yiddish during English, can prompt review. Manual overrides take precedence for their duration. See [the measured limitations](./ROADMAP.md#automatic-language-switches-and-screen-rehearsal).

### Passage timing and correction

The cue planner turns absolute times into 16 kHz sample indices. It validates the ordered list and applies the existing pause detector inside each interval. A leading cue can override the default language. The two columns share those exact intervals. A single Yiddish model rejects mixed clips. Base + Yiddish groups the indices by engine, disposes one worker before loading the next and restores results at their original indices.

Reviewers compare drafts before editing a separate text field. The checks look for specific differences such as negation, chapter numbers, repeated loops, quote marks and glossary terms. They cannot determine who spoke or recover a missing quotation. A confirmed passage retains its source language and timing during translation. Both engines skip translation when the passage is already in the target language. A change of the source language selector overrides the per-line languages. The two review stages have independent approvals. Only confirmed timed lines from the selected run enter WebVTT. All comparison records remain local and separate from training permission.

### What we have verified

The automated tests cover term matching, segment boundaries, right-to-left text comparison, anonymous access and session validation. The two smaller Whisper engines ran on a synthetic English recording in a desktop browser. Both translation engines also ran on English-to-Hebrew and Yiddish-to-English text. These checks show that the workflow runs. They do not establish accuracy on a farbrengen.

**Yiddish smoke test · glossary enabled**

> מיר לערנען חסידות יעדן טאָג. מיר מאַכן אַ דירה בתחתונים.

| Engine | Observation |
| --- | --- |
| NLLB-200 | Returned “We learn Chassidus Every day. We make a Dirah b’Tachtonim.” The meaning survived, with capitalization to fix. |
| M2M-100 | Preserved both protected expressions but misread the opening and repeated characters. The result was unusable. |

This typed example bypasses speech recognition. It demonstrates why term matching and sentence meaning need separate review. A representative recording with overlapping voices, background noise and mixed languages is still needed.

### Data and dependencies

| Destination | What it receives |
| --- | --- |
| Cloudflare | Requests for the application, the signed session handoff and normal request metadata |
| Private ChatGPT site | Sign-in and session initiation |
| jsDelivr and Hugging Face | Requests to download the model runtime and weights, including ordinary network metadata |
| Browser tab | The selected file, decoded samples, transcripts, translations, votes and notes |
| Local downloads | Exports the reviewer chooses to save, excluding audio |

The app has no server-side recording store or remote inference API. The browser may cache model files. Review data is held in memory and should be exported before leaving. Models can be large and first downloads can be rate limited. NLLB-200 is limited to noncommercial research. Neither an OpenRouter account nor a metered AI service is required.

### Source map

| File | Responsibility |
| --- | --- |
| [dist/app.js](./dist/app.js) | File decoding, range selection, scheduling, review and export |
| [dist/core.mjs](./dist/core.mjs) | Model registry, language codes, segmentation, translation and word alignment |
| [dist/glossary.json](./dist/glossary.json) · [matcher](./dist/glossary.mjs) | Versioned data shared by the UI and translation workers. The owner gate covers both assets. |
| [tests/glossary.test.mjs](./tests/glossary.test.mjs) | Checks references, form collisions, RTL text, date punctuation and contextual exceptions |
| [dist/detect.js](./dist/detect.js) · [dist/language.mjs](./dist/language.mjs) | Local model loading, rolling decisions, review intervals and language overrides |
| [dist/caption-preview.mjs](./dist/caption-preview.mjs) | Timed playback of confirmed text with language direction and blank gaps |
| [dist/timing.mjs](./dist/timing.mjs) | Manual cue validation and interval boundaries |
| [dist/fidelity.mjs](./dist/fidelity.mjs) | Chapter notation, review prompts and confirmed subtitle selection |
| [tests/fidelity.test.mjs](./tests/fidelity.test.mjs) · [tests/timing.test.mjs](./tests/timing.test.mjs) | Phrase and timing regression tests, including counterexamples |
| [dist/engine.js](./dist/engine.js) | Browser inference, progress and output for each segment |
| [cloudflare/worker.mjs](./cloudflare/worker.mjs) | Domain, signature and session checks, protected assets |
| [cloudflare/private-gateway.mjs](./cloudflare/private-gateway.mjs) | Separately deployed sign-in handoff |
| [cloudflare/build.mjs](./cloudflare/build.mjs) | Explicit list of files included in the Worker |
| [cloudflare.config.ts](./cloudflare.config.ts) | Production Worker and custom domain configuration |
| [tests/core.test.mjs](./tests/core.test.mjs) | Glossary, segment alignment and access-control checks |

## 3. Proposed live captions for 770

The private app currently analyzes files and previews accepted lines against the recording clock. It does not capture a live feed or broadcast to listeners. In live mode the room and the online player should share a single set of caption events, with different presentation times.

```mermaid
flowchart TD
  I["Authorized soundboard feed"] --> C["Clock and short audio buffer"]
  C --> S["Continuous multilingual recognition"]
  C --> L["Language detection"]
  L --> R["Specialist recheck"]
  C --> R
  S --> T["Timed transcript with revisions"]
  R --> T
  T --> M["Translate once per target language"]
  M --> O["Operator checks and holds"]
  O --> D["Approved caption events"]
  D --> H["Hall display"]
  D --> V["Online player synchronized to video"]
```

- **Keep listening during a switch.** Start a multilingual draft immediately. Run language identification alongside it. A specialist can recheck buffered speech while recognition continues. Avoid blocking the first draft on the detector or repeatedly loading model weights. Keep alternate readings and glossary explanations with the operator.
- **Keep one clock.** Assign a stable cue ID, source start and end, language, revision and status to each passage. A correction replaces the earlier version. Preserve text already in the listener’s language. Translate once for each other language and distribute the result to all viewers. Hold unclear quotations, names, numbers and negations for review.
- **Match the listener’s audio.** Display approved text in the room as soon as possible. Schedule the same cue online against the player’s media time so the caption follows buffering, pause and seek. Viewers need only a caption display. They should never load speech models or receive private drafts.
- **Measure the whole path.** Replay approved material at normal speed without future audio. Log the end of each phrase, first readable caption, stable translation and actual render time. Report median and 95th-percentile lag per target and display, visible corrections, gaps and errors that change the meaning. A fast scan of a file alone cannot establish live performance.

Before adding any remote engine, decide what audio may leave the device, how long it may be retained, who can view it and what it may cost. Keep provider credentials server-side. A future API router could sit behind a translation adapter. Keep the engines fixed during evaluation so results remain attributable.
