# MilleLens · 千人镜

**[Offline app](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens.html) · [71-second demo](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens-demo.mp4) · [Anatomy preview](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens-atlas-preview.png) · [All downloads](https://github.com/Yy11lucky/millelens/releases/tag/v1.1.0)**

[中文](README.md) · [Evidence ledger](docs/EVIDENCE.md) · [Evaluation notes](docs/EVALUATION.md) · [Procedural models](modeling/README.md)

**How many people in each trial arm experienced the outcome?**

MilleLens is a bilingual, local-first tool for discussing published clinical trial results. Explore two groups on the same 1,000-person scale, check a numerical statement against an explicit endpoint, and take a question back to a clinician.

![POINT trial with an AI-generated brain illustration, counts and rounding explanation](docs/images/study-en.png)

## Look closer

Select the illustration for [detail views](docs/images/atlas.png), zoom and pan. **View 3D** switches to a separately modeled interactive object. The [three AI-generated images](docs/ATLAS.md) and the procedural models are illustrations only. They are not registered to one another or validated for anatomical localization.

## Present a trial

Choose **Present** in Study view. The first two steps cover the primary and safety outcomes separately. The third brings both to the screen with a question for discussion. Navigate with the arrow keys or on-screen controls. Escape returns to the original study view.

The evidence panel plots published hazard ratios and 95% confidence intervals on a log scale. The dot arrays use observed counts. Switching the frame updates the dots, percentages and numerators together. The one-page PNG includes a locally generated QR code containing only the paper’s public DOI link. Opening that link requires a network connection.

## Try a difficult example

In [POINT](https://pubmed.ncbi.nlm.nih.gov/29766750/), the observed proportions for major ischemic events were 160/2,449 and 121/2,432. They round to 65 and 50 per 1,000. The gap calculated before rounding is 15.58 per 1,000, which rounds to 16. **View math** shows how both results arise. Switch to major hemorrhage to see the second outcome.

- **Study view** pairs reversible dot arrays, trial eligibility, event definitions and article links. Each trial also has an original interactive organ illustration.
- **Claim check** tests a short numerical statement in Chinese or English. Character n-gram retrieval can flag a topic mismatch. Deterministic checks compare units, arm and direction. Ambiguous claims are routed to human review.
- **Teach-back** offers a private rehearsal, a checklist, and a one-page discussion card with both outcomes and a selected question. Free text is excluded.
- **Custom data** accepts aggregate participant counts. The text importer recognizes formats such as `18 of 200 people (9%)`, checks an adjacent percentage and requires explicit group assignment. Drafts stay separate from the curated library.

> Educational prototype. Only selected outcomes are shown. The display uses observed proportions with no adjustment for censoring. It cannot predict individual benefit or guide diagnosis, prescribing or treatment. It has not been clinically validated. Do not enter personal information or clinical records.

## Use or build

Open the standalone `MilleLens.html` in a modern browser, or use Node.js 22.18+ and npm to build it. The assets are already in the source tree. Python is only needed to regenerate the models.

```sh
npm ci
npm run dev
npm run build
```

- For development, open [localhost](http://127.0.0.1:5317/). Choose **EN** or append `#read/POINT/primary/en`.
- The offline `dist/MilleLens.html` embeds scripts, models, images, fonts and notices. No server, account, API key or model service is required. External article links need internet access.
- For static hosting, serve `dist/index.html` with the `assets` directory and `THIRD_PARTY.txt`. Relative asset paths support project subdirectories. Use `npm run preview` for a local preview.
- If WebGL 2 is unavailable, the reader still works with pre-rendered illustrations. Use pointer drag, cursor keys or Home to manipulate an interactive model.

## Reproduce checks

```sh
npm test
npm run evaluate
npm run models:check
npm run verify
```

On Windows the browser suite uses Edge by default. Elsewhere install Chromium with `npx playwright install chromium`. Set `PW_CHANNEL=chromium` to select it explicitly. The suite uses port 5362. Run `npm run screenshots` after building to recapture the documentation in an offline browser.

The evaluation runner writes 64 authored regression inputs to `artifacts/inputs.json` and accepts external predictions via `npm run evaluate -- path/to/predictions.json`. Supply a JSON array with one object per case, for example `{"id":"ML-001","status":"review"}`. Valid labels are `aligned`, `conflict` and `review`. These checks are development fixtures. Independent validation would require new cases, readers and adjudication.

## Credits

The [MIT license](LICENSE) applies to the source code, project mark and procedural geometry, and to any rights the contributors hold in the generated illustrations. See [third-party notices](THIRD_PARTY_NOTICES.md). The [trial ledger](docs/EVIDENCE.md) links to the original publications. Full papers and participant records are not distributed.
