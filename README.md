# 770 Translation · Farbrengen Lab

[Open the private lab](https://770translation.com). Sign in with the owner’s ChatGPT account. This pilot compares recorded passages. Live streaming and synthesized interpretation are outside this version.

[Browse the trilingual glossary](./GLOSSARY.md) · [View the architecture and planned live pipeline](./ARCHITECTURE.md) · [Should we train our own AI model?](./ROADMAP.md)

## Try a comparison

1. On a desktop browser, choose **Try sample** for an English recording made with speech synthesis, or select a local recording up to 100 MB. Start with a short passage and select the main spoken language. For mixed speech, choose **Detect switches** or mark the start and return manually.
2. Under **Transcription**, try Whisper Tiny and Whisper Base. Use Yiddish Whisper for a Yiddish clip or **Base + Yiddish** for detected or marked switches. Both columns use identical time ranges.
3. Replay a timestamp. Choose **Review transcript** and correct the words. Use **Translate confirmed passages** to send only checked lines to both translators. For separate experiments, you can still compare raw transcripts or paste your own. Pick one target per run. Compare M2M-100 and NLLB-200, then run the other target separately.
4. Toggle glossary protection to compare the raw models against the glossary-assisted results. The glossary preserves known expressions such as דירה בתחתונים. It translates surrounding fragments separately, which can affect grammar. A fluent reviewer should check the result.
5. Compare differences and save votes or notes in an export before leaving the page. Local exports can contain sensitive text. Keep them out of version control. **Paste result** can compare outside results or human references without downloading models.

The browser fetches Transformers.js from jsDelivr and model files from Hugging Face. Those hosts receive ordinary download requests. Audio decoding, inference and review happen on your device. The site has no recording upload endpoint and uses no paid inference API. Closing or reloading the page loses unsaved comparisons. Model files may stay in the browser cache. For a first run, allow roughly 120 MB for the two smaller speech models, around 760 MB for the optional Yiddish model, and 1.53 GB for both translators, plus runtime and memory overhead. Downloads may be rate limited. Retry later if necessary.

This is a private evaluation. [NLLB-200](https://huggingface.co/facebook/nllb-200-distilled-600M) is for noncommercial research. Review each model’s license before any public or commercial rollout.

## Try automatic language detection

Select the language at the start of the clip. Choose **Detect switches** under the player. The first scan needs about 38 MB of downloads for the detector and its runtime. Scanning and speech recognition run locally. You can stop the scan or keep using manual cues if the download fails.

- The default comparison after a scan uses Tiny in A and **Base + Yiddish** in B. B runs Yiddish Whisper on Yiddish and Whisper Base with the corresponding language setting on Hebrew and English. If a column holds pasted text, the lab keeps it and uses the other column for routing. If both hold pasted text, select **Base + Yiddish** yourself to run speech recognition.
- Check the proposed times. Open **Short or uncertain passages** and replay a timestamp. A language choice there applies only to that interval. Keep the current language for a false alarm. Ashkenazi Loshon Kodesh can sound like Yiddish to the detector. A high score can still be wrong.
- Choose **Clear scan** to discard generated cues. Changing the clip or starting language also clears them. To fine-tune a boundary, edit **Mark language switches**. Editing converts the list to manual cues. The scanner will never overwrite a nonempty manual list.
- Choose **Run comparison**. Review automatic changes as well as short quotations before confirming. The JSON export includes the scan decisions and overrides for comparisons that used a scan.

## Rehearse the listener screen

Choose **Preview captions** after confirming a timed transcript or translation. Use **Full screen** where supported. The recording plays from the first confirmed passage. Gaps and held passages stay blank. Stop sharing before closing the preview, which returns to the private review screen. This rehearses timing and readability on a recording. It has no live microphone or remote viewer connection.

## Review a switch without losing the surrounding talk

In the authorized Paltiel excerpt, the speaker moves from English into Yiddish for just a few words. To repeat the test, use the 59.35-second cut in [the recording notes](./ROADMAP.md#what-we-learned-from-sofer). Times are relative to the selected file. Mark the return to English as well as the switch to Yiddish.

1. Choose English, open **Mark language switches**, and pause at each boundary. Choose a language and press **Add at playhead**, or enter these two lines manually.

   ```text
   0:06.66 yi
   0:08.30 en
   ```

2. Compare Whisper Base with **Base + Yiddish**. Both use the marks. The second column runs the Yiddish specialist only on the marked Yiddish interval. Allow about 836 MB of model downloads on the first run. Use **Paste result** in both columns to review existing text without any model downloads. Leave an empty line for a missed passage.
3. Select the time to replay a passage. Under **Review transcript**, type what you hear or start from a draft. Keep the original language, the speaker’s negation and any quotation. **Hold** anything unclear. A correction needs a fresh **Confirm**. Review prompts are clues and can be wrong. Silence from the checker never certifies a caption.
4. Choose **Translate confirmed passages**. Preserve the line breaks to keep audio alignment. A mixed-language transcript can target the main language too. For instance, choosing English keeps the English lines verbatim while translating the Yiddish passage. **Detach timing** makes a plain text copy. The original comparison stays in the tab.
5. Confirm or hold translations independently. **Export → Confirmed WebVTT** includes confirmed timed lines from this comparison only. All other intervals stay blank. JSON, CSV and readable text are private review records that also contain raw and held material. Saving a review grants no training permission. Keep listener explanations in the notes.

A marker can also divide two passages of the same language. The player uses the recording clock, including fractions of a second. Longer intervals are still divided near pauses. The timing applies to whole passages. Individual words have no timestamps. Use [the test results](./ROADMAP.md#reviewing-language-switches) to see where the approach helped and where it still failed.

## Look up an expression

Open [Glossary](https://770translation.com/#glossary) in the lab or select a match below the shared transcript. Try `Diro b’Tachtoinim`, `דירה בתחתונים` or `פֿאַרברענגען`. Choose a source to narrow the results. Expand **Spellings and sources** to check the original term. **Download JSON** saves the whole dictionary without any recording, transcript or review notes.

Glossary protection applies during translation. It keeps the short caption separate from the longer explanation. A **Check context** match stays in the original sentence for the translation engine. Try `עבודה` next to `עבודה שבלב`. The first may refer to a job, while the full expression refers to prayer. Compare with protection off and review both readings in context. The glossary does not rewrite speech recognition results. Check a possible joined or misspelled דירה בתחתונים against the audio. Verify the spoken chapter number independently before confirming it. A punctuated number following a chapter marker can be rendered in English digits, so קאפיטל קי״ט gives 119 and קאפיטל קפ״ט gives 189. No number is inferred from the title.

### Maintaining the glossary

Edit [dist/glossary.json](./dist/glossary.json) and increment its version. Each entry has short captions (`en`, `he`, `yi`), an Ashkenazi spelling, aliases, original explanations in `sense`, source headwords and, for the Jewish Knowledge Base, the index letter. Look up a term in the linked source to check its sense. Use a separate note for editorial advice. Do not fold an interpretation or a biographical detail into a spoken line.

Begin with `protect` set to false. Enable it only when substituting the caption preserves the meaning. Add ambiguous variants to `reviewForms` and words that should only appear in search to `lookupOnly`. Use `isolated` for fragments that require their own passage. Keep each normalized form unique. Run `node scripts/render-glossary.mjs` to refresh the [readable glossary](./GLOSSARY.md), then `npm test`. Include both the data and its rendered page in the same commit.

## Development

Use the Node version in .node-version, then run the following commands.

```sh
npm ci
npm run build
npm run deploy -- --dry-run
```

The build runs the tests, packages an explicit list of files from dist inside the Worker, and builds Cloudflare’s deployable output. To exercise the UI alone, serve dist on loopback with a local static server. That development view skips authentication. Never publish dist to a public static host.

The engine registry lives in dist/core.mjs. The search and matching rules are in dist/glossary.mjs. dist/engine.js runs the current adapters in isolated browser workers. Each adapter takes the same ordered segments and emits one line per segment with progress and error events. dist/app.js owns the comparison and export UI. Keep vendor-specific request and language-code mapping in the adapters. Any future remote engine needs explicit user consent and server-side secrets.

## Deployment

The existing Cloudflare Worker is farbrengen-lab-770. Its custom domain is 770translation.com. Workers Builds watches ch0ss1d/770-live-translation on main from the repository root. Build with `npm run build` and deploy with `npm run deploy`. Preview URLs and workers.dev are disabled. Verify the commit and result in Cloudflare under Workers & Pages, farbrengen-lab-770, Builds. Review code before merging into main because it will go live.

cloudflare/worker.mjs gates all application assets. The separately hosted owner-only ChatGPT site runs cloudflare/private-gateway.mjs. It creates a short-lived signed handoff form for the fixed domain. The Worker checks its origin and signature and sets an HTTPS-only, HttpOnly, host-only session cookie valid for up to four hours. Revoking access at the sign-in site alone does not end an existing session immediately. Only a public verification key and the sign-in URL are in cloudflare/verification.json. The private key belongs in the sign-in site’s protected LAB_SIGNING_KEY environment variable. Do not commit credentials or expose that signing service publicly. A push to main updates the Worker only. Gateway changes need a separate private deployment.
