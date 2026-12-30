# HandsOn project website · ICLR 2027

Live homepage: https://llltttwww.github.io/HandsOn-website/

A buildless research project page. Serve `dist/` with any static HTTP server:

```sh
python3 -m http.server 8765 --directory dist
```

## Publishing

GitHub Pages publishes the `docs/` directory on `main`. It is a byte-for-byte copy
of `dist/`, prepared by `python3 tools/prepare-pages.py` before each publication.
All assets use relative paths so the site works under the project URL above.
The canonical and social sharing URLs in `dist/index.html` point to that URL.
The homepage has its own public repository; the benchmark repository is separate.

## Content and provenance

`dist/index.html`, `style.css`, and `app.js` contain the page. The task catalog is
`dist/assets/tasks.json`. All media are local; the page needs no third-party CDN,
analytics, database, or build service. Core-50 and Transfer-16 results follow the
manuscript; DP is reported separately with its comparison caveat. GPT-6
success is shown with its own sample and interaction budgets. The Transfer-16
GPT-6 table contains success rates only. The site displays only measured results.

`dist/leaderboard.html` opens with a success-rate chart. It shows overall
rankings by default. Core-50 and Transfer-16 each show all measured scores
for that suite, including zeroes. The DP reference appears only on Core-50.
Select a bar to open that model's details in the full table. The chart uses
the same data and logos as the table and switches to horizontal bars on
narrow screens. Table filters and sorting apply only to the table.

Below the chart are the overall top three, the full table with track filters,
timing results, protocol notes, dated updates and submission instructions.
Each row shows a logo, the model's organization and its
type (VLA, WAM, VLM agent, ...); selecting a row shows its protocol, trial
counts and links. Its source is `dist/assets/leaderboard.json`, generated in the
benchmark repository. The *HandsOn version* column uses each entry's
`evaluator_version` field. The historical scores use `v1.0`. Record the
version used for the trial, even if the results appear after a new release.
The *Evaluated by* column names who produced each
score (the HandsOn team or the submitting team); all entries are ranked
together. The page's "Submit results" section links the benchmark
repository's submission guide (`leaderboard/README.md`). After a submission
is merged there, copy the benchmark's `docs/results/leaderboard.json` into
`dist/assets/`, add a dated line to the Updates list in
`dist/leaderboard.html`, and run `python3 tools/prepare-pages.py`. Logos are
square PNG tiles in `dist/assets/orgs/`, mapped in `dist/leaderboard.js`
(`MODEL_LOGOS` for a model family's own mark, otherwise `ORG_LOGOS` by the
entry's `organization`). An organization without a tile shows its initials.
The joint Gamma Robotics & TeleAI entry uses the [Gamma Robotics organization avatar](https://github.com/Gamma-Robot)
and credits both contributors. The Yinwang mark is the [official website icon](https://www.yinwang.com/favicon.ico)
from [Yinwang](https://www.yinwang.com/cn/).
The Horizon Robotics mark comes from its [GitHub organization](https://github.com/HorizonRobotics).
The Qwen mark comes from [Qwen](https://qwenlm.github.io/favicon.png).

Keep the following HandsOn team entries when refreshing the benchmark export
until it includes their results. Each report links to all 66 task scores.

| Zero-shot report | Task results |
| --- | --- |
| [Gemini 4 Neon](dist/gemini-4-neon.html) | [CSV](dist/assets/gemini-4-neon-tasks.csv) |
| [Qwen4-Max](dist/qwen4-max.html) | [CSV](dist/assets/qwen4-max-tasks.csv) |
| [Claude Opus 5.6](dist/claude-opus-5-6.html) | [CSV](dist/assets/claude-opus-5-6-tasks.csv) |
| [Claude Sonnet 5.6](dist/claude-sonnet-5-6.html) | [CSV](dist/assets/claude-sonnet-5-6-tasks.csv) |

The Gemini logo comes from [Gemini](https://gemini.google.com/).

`leaderboard.html#timing` explains simulation seconds and elapsed minutes for
successful zero-shot trials. The section covers the eight HandsOn team runs
published through 2026-12-26. Each success has equal weight. Use the same trial
selection as the score for each model, including Fable's 100-response cutoff.
Compute simulation time as control steps divided by 30 and wall-clock time
as `wall_seconds` divided by 60. Take means and medians before rounding.
The GPT-6.3 Astra example splits the mean elapsed time into inference,
rendering and the remainder. The timing section is independent of rank.

The page follows the conventional structure of research project pages such as
RoboCasa and Nerfies, without copying their code or media.

The opening figure retains the author's requested tall composition, natural arm
pose. The dangling cable beside the leftmost freestanding hand is removed.
Its source image is `dist/assets/handson-overview.jpg`
(SHA-256 `28d0c87f2c0242cd58bb604da5affdc4a2245aad07fd36b2e8555a36cb84d102`).
The responsive WebP files and social card derive from this image. It retains its tall composition independently of the paper's first figure.
The score panel now includes GPT-6; `tools/results-source.json` records the
verified manuscript data and `tools/update-results-artwork.py` rebuilds it.
Video assets are maintained separately.

The hero retains text affiliations and displays the official NatureWill logotype
at a small size in the upper-left corner of the hero. `dist/assets/naturewill-logotype.svg` matches the manuscript
asset (SHA-256 `52687b0b6e2459d46c9efef3d0dbcd00242735e9743774bc6d2badbe6c9dc13d`).

The archived local PDF follows the current author-approved arXiv manuscript,
working tree based on `92a2920`, with 56 pages. The repository links point to
`TsinghuaC3I/HandsOn`, and the author affiliations match the current Overleaf source. It includes
GPT-6 with `move_eef`, the unified 660-trial results, updated comparisons,
and the API-cost and wall-clock rationale for ten episodes per task.
The HandsOn project mark and small NatureWill header logo are retained. Image compression
preserves the exact extracted text of every page; hashes and provenance are in
`tools/paper-source.json`.
Author order, affiliations, and contribution markers are in `tools/author-source.json`.
HandsOn was accepted at [ICLR 2027](https://iclr.cc/Conferences/2027).
Keep the conference BibTeX in sync with the [benchmark repository](https://github.com/TsinghuaC3I/HandsOn#-citation).
The Paper button links to the [arXiv version](https://arxiv.org/abs/2610.26765).

The overview film (`dist/assets/overview.mp4`) is the 1080p cut of the separately maintained
`handson-promo-2min` project (deliverable `out/HandsOn_promo_2min.mp4`), re-encoded for the page
at 1920 px with CRF 24; its poster is the title card at 12.0 s. Source, encode settings and
hashes are in `tools/video-source.json`. Its numbers follow the current manuscript (`92a2920`),
its links point to `TsinghuaC3I/HandsOn`, arXiv `2610.26765` and the Hugging Face dataset, and
its closing hero carries the same cable repair as the opening figure.

`tools/film-copy.ts` is the copy of the earlier line-art cut (`Film` composition) from
`dexomni-film`, kept for reference; editing it does not change the published film.

## Updating

Use an explicitly verified manuscript checkout and freshly compiled PDF:

```sh
python3 tools/sync-authors.py /path/to/current/root.tex --revision VERIFIED_COMMIT
python3 tools/update-paper.py --source /path/to/current/root.pdf --revision VERIFIED_COMMIT
python3 tools/prepare-social.py --font /path/to/sans-font.ttf
```

`prepare-assets.py` is for a complete media refresh. Pass the source film project
and video cards directory explicitly, alongside the verified manuscript and film:

```sh
python3 tools/prepare-assets.py \
  --project-root /path/to/workspace \
  --film-root /path/to/film-project \
  --cards-dir /path/to/video-cards \
  --ffmpeg /path/to/ffmpeg \
  --manuscript-root /path/to/current/manuscript \
  --overview-video /path/to/reviewed/film.mp4 \
  --paper-pdf /path/to/current/root.pdf \
  --paper-revision VERIFIED_COMMIT
```

The workspace must contain `handson-release/`. The film project supplies
`public/fonts/InterTight-normal-200_900.woff2` and `public/img/rerender_{a,b,c,d}.png`.
The cards directory supplies `manifest.json`; relative `src` entries resolve
against that directory. If a source is unavailable, the script uses the matching
`sim_hammer.mp4` or `sim_spoon.mp4` in the cards directory.

The script regenerates website media but does not modify the source manuscript,
simulation assets, or video project. The explicit inputs prevent silently
selecting an old cached manuscript or film.

## Validation

```sh
node tools/check-site.cjs
SITE_URL=https://llltttwww.github.io/HandsOn-website/ node tools/check-site.cjs
```

Requires Playwright and a browser. `PLAYWRIGHT_MODULE` and `BROWSER_PATH` may point
to existing installations. Checks cover the 66-task gallery, search, dialogs,
result tabs, citation copy, image loading, video playback, PDF download,
leaderboard bars and model details, and mobile/tablet overflow. Review rendered PDF pages and changed film scenes before
publishing. `tools/qa/` is local-only and is not part of the public repository.
