# 770 Translation · Farbrengen Lab

[Open the private lab](https://770translation.com). Sign in with the owner’s ChatGPT account. This pilot compares recorded passages. Live streaming and synthesized interpretation are outside this version.

[Browse the trilingual glossary](./GLOSSARY.md) · [View the architecture and planned live pipeline](./ARCHITECTURE.md) · [Should we train our own AI model?](./ROADMAP.md)

## Try a comparison

1. On a desktop browser, choose **Try sample** for an English recording made with speech synthesis, or select a local recording up to 100 MB. Start with a short passage and select the main spoken language. For speakers who switch languages, compare separate clips.
2. Under **Transcription**, try Whisper Tiny and Whisper Base. The Yiddish specialist is an additional option for Yiddish. Use the same time range for both engines.
3. For **Translation**, use either result as the shared transcript or type your own. Correct any mistranscribed words first. Pick one target per run. Compare M2M-100 and NLLB-200, then run the other target separately.
4. Toggle glossary protection to compare the raw models against the glossary-assisted results. The glossary preserves known expressions such as דירה בתחתונים. It translates surrounding fragments separately, which can affect grammar. A fluent reviewer should check the result.
5. Compare differences and save votes or notes in an export before leaving the page. Local exports can contain sensitive text. Keep them out of version control. **Paste result** can compare outside results or human references without downloading models.

The browser fetches Transformers.js from jsDelivr and model files from Hugging Face. Those hosts receive ordinary download requests. Audio decoding, inference and review happen on your device. The site has no recording upload endpoint and uses no paid inference API. Closing or reloading the page loses unsaved comparisons. Model files may stay in the browser cache. For a first run, allow roughly 120 MB for the two smaller speech models, around 760 MB for the optional Yiddish model, and 1.53 GB for both translators, plus runtime and memory overhead. Downloads may be rate limited. Retry later if necessary.

This is a private evaluation. [NLLB-200](https://huggingface.co/facebook/nllb-200-distilled-600M) is for noncommercial research. Review each model’s license before any public or commercial rollout.

## Look up an expression

Open [Glossary](https://770translation.com/#glossary) in the lab or select a match below the shared transcript. Try `Diro b’Tachtoinim`, `דירה בתחתונים` or `פֿאַרברענגען`. Choose a source to narrow the results. Expand **Spellings and sources** to check the original term. **Download JSON** saves the whole dictionary without any recording, transcript or review notes.

Glossary protection applies during translation. It keeps the short caption separate from the longer explanation. A **Check context** match stays in the original sentence for the translation engine. Try `עבודה` next to `עבודה שבלב`. The first may refer to a job, while the full expression refers to prayer. Compare with protection off and review both readings in context. The glossary does not rewrite speech recognition results.

### Maintaining the glossary

Edit [dist/glossary.json](./dist/glossary.json) and increment its version. Each entry has short captions (`en`, `he`, `yi`), an Ashkenazi spelling, aliases, original explanations in `sense`, source headwords and, for the Jewish Knowledge Base, the index letter. Look up a term in the linked source to check its sense. Use a separate note for editorial advice. Do not fold an interpretation or a biographical detail into a spoken line.

Begin with `protect` set to false. Enable it only when substituting the caption preserves the meaning. Add ambiguous variants to `reviewForms` and words that should only appear in search to `lookupOnly`. Keep each normalized form unique. Run `node scripts/render-glossary.mjs` to refresh the [readable glossary](./GLOSSARY.md), then `npm test`. Include both the data and its rendered page in the same commit.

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
