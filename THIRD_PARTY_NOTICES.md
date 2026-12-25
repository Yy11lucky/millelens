# Third-party notices

MilleLens assets developed in this repository, including the project mark, modeling scripts, generated meshes and rendered organ posters, are offered under the [project MIT license](LICENSE). Icon glyphs and the embedded fonts retain their respective licenses.

| Component | Role | License |
| --- | --- | --- |
| [React, React DOM, Scheduler](https://github.com/facebook/react) | Application UI and scheduling | MIT |
| [Three.js](https://github.com/mrdoob/three.js) | WebGL scene and glTF loading | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Geometry preparation and decoder | MIT |
| [Lucide React](https://lucide.dev/license) | Interface glyphs, including Feather-derived icons | ISC and applicable MIT notices |
| [Manrope via Fontsource](https://fontsource.org/fonts/manrope) | Local Latin variable font | SIL Open Font License 1.1 |
| [Noto Sans SC 2.004](https://github.com/google/fonts/tree/main/ofl/notosanssc) | Simplified Chinese variable font, subset and renamed MilleLens Han | [SIL Open Font License 1.1](licenses/NOTO-SANS-SC-OFL.txt) |
| [uqr](https://github.com/unjs/uqr) | Local QR encoding for DOI links on discussion cards | MIT |

[The bundled runtime license texts](licenses/THIRD_PARTY.txt) include the project license followed by upstream notices. The [portable builder](scripts/portable.mjs) also writes the notices to `dist/THIRD_PARTY.txt` and embeds them in `dist/MilleLens.html`. Retain the notices when redistributing the compiled application. Regenerate the source snapshot after runtime dependency upgrades.

The three [AI-generated illustrations](docs/ATLAS.md) were created with OpenAI ImageGen and no patient photographs or third-party meshes. Any rights held by project contributors in those illustrations are offered under the project MIT license. Anatomical reference links provide background only. The diagrams have not been independently reviewed for anatomical accuracy.

The repository contains a renamed subset of Noto Sans SC 2.004. The normal build uses the checked-in WOFF2 file. To extend the glyph set, download the [variable font](https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf) and run `python scripts/subset_type.py path/to/NotoSansSC.ttf` with FontTools and Brotli. The script verifies the source SHA-256 and collects Chinese characters from the UI. For characters beyond that subset the browser falls back to system fonts.

The npm lockfile records build and test dependencies. Python libraries listed in [modeling/requirements.txt](modeling/requirements.txt) are optional authoring tools and are not shipped with the application. Documentation images are captures of the running project.

Clinical results are factual summaries from the [linked publications](docs/EVIDENCE.md). No article PDFs, published figures, patient records or third-party 3D organ assets are redistributed. The original publications and marks remain with their respective holders. Listing a study, organization or library does not imply endorsement.
