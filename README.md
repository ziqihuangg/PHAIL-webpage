# PHAIL-webpage

A static research dashboard mapping physical AI tasks, evaluation metrics, models, and benchmarks.

## 1. Links

| | |
| --- | --- |
| Public | https://ziqihuangg.github.io/PHAIL-webpage/ |
| Local dev | `bash tools/preview.sh`, then open http://127.0.0.1:4173/ - runs `tools/preview_server.py` (caching off; the meeting-notes box, the baseline and the raw-source refresh can save) |
| Checks | `check.html` (Internal Work in Progress → Checks) - every check on data, formulas, explanations, sources and text, run in the browser |

No build step, nothing to install, no external requests - every page can also be opened directly from disk (notes are then read-only, and the Checks tab skips the two scans that need http). Every number is computed by the page's own JavaScript when it loads. The one third-party library, KaTeX (MIT), is vendored in `assets/vendor/katex/` and typesets the formulas on the Ranking tab.

## 2. What the webpage does

It maps what physical AI is and which benchmarks measure it, tracks results across benchmarks and models, ranks models across boards with a draft index, and records **who produced every number**, not just what the number is.

Tabs, left to right:

| Page | File | What it does |
| --- | --- | --- |
| Physical AI Index | `physical-ai-index.html` | The index's architecture, from the team sheet: the three layers (Fundamentals, Applications, Next Discovery) as columns, the eight disciplines as rows, then physical reasoning and spatial understanding (Fundamentals only). Each block lists its pilot-run benchmarks and opens its results; the summary gives the number of questions (per benchmark, the most any setup finished or planned). The PhAIL mark links here |
| Pilot Run Results | `pilot-run.html` | The pilot run (18-24 Nov 2026): one row per model setup (model, harness, reasoning level), one column per benchmark, grouped by block; switch between score, progress, API cost, tokens and time. Narrow columns (benchmark names written vertically; a cell's full text on hover); an API-cost table by layer and discipline below. `?block=<id>` shows one block with its totals and its figures (`data/pilot-figures.js`, images in `assets/pilot-figures/`: from the team's Feishu docs, only what Ziqi cleared for publishing); the same figures open in a panel when the pointer rests on a benchmark name, here and on the Physical AI Index tab. Totals add only what adds up (task runs, API cost); scores are never averaged across benchmarks. The site names no one: who runs each benchmark is left out of the data |
| Scope | `index.html` | Left-to-right taxonomy tree of physical AI (Execution / Design / Supporting capabilities) with every known benchmark; all counts are computed from `data/scope.js` on load. Below the tree: every benchmark in plain words, and the metric glossary |
| Physical Index | `physical-index.html` | One score per model, recomputed live: Embodied First Exam (% of core tests solved) and the CAD Index (normalized average, all models), each divided by its own top score x 100, then a weighted sum (50/50 in `data/physical-index.js`); a model missing a component gets 0 for it. Stacked bar shows each component's share. The earlier rank-only version is kept under Internal Work in Progress → Deprecated (`physical-index-ranks.html`) |
| Robotics Index | `robotics-index.html` | Draft cross-board index for robot manipulation: switches, index chart, method with formulas, board weights, capability heatmap, model gaps, board agreement and pooled-vs-single check, size scatter, ranking factors |
| CAD Index | `cad-index.html` | Weighted average of the three board scores (0-100, as published) - BenchCAD 1.0 Vision2Code (with tools; vendor rows at half weight), BenchCAD 2.0 Core, 4DCodeBench - for models on all three (`defaults.method: "swa"`, `requireAll` in `data/ranking-cad.js`), boards weighted by headroom. Chart: the index beside each board's own ranking (`js/pages/rank-compare.js`). Normalized average and pairwise fit are switches |
| Ledger | `tasks.html` | The filterable evaluation ledger - every cited record, with a chart of whichever board is in view |
| Charts | `charts.html` | One chart per published table, plus the cross-board comparison that explains why the index never adds numbers across boards |
| GPT-6 Astra | `gpt-6-astra.html` | Model spotlight: one model read across six published sources |
| Mobile Manipulation Platforms | `benchmark-landscape.html` | Internal comparison of Mobile / Loco-Manipulation and Dexterous benchmarks: tasks, tested robots/models, asset provenance and counts, simulator, reuse guide and coverage audit |
| Related work | `related.html` | Internal notes on closely related projects (noindex) |
| TODO | `todo.html` | The one list of open work, plus meeting notes from every tab |
| Checks | `check.html` | Runs every check (section 4) and lists what failed, what to look at, and what moved since the saved baseline |
| (no tab) | `models.html` | Model spec sheet, kept so old links resolve |
| (redirects) | `about.html`, `metrics.html` | Forward to `index.html`; `metrics.html` to the metric glossary at `index.html#metrics` |

Tabs are defined only in `js/common/site.js`: `pageLinks` are the top-level tabs (Physical AI Index, Pilot Run Results); `internalLinks` (Scope, Physical Index, Robotics Index, CAD Index, Ledger, Mobile Manipulation Platforms, Charts, GPT-6 Astra, Related work, TODO, Checks) and `deprecatedLinks` (the rank-based Physical Index) sit under one "Internal Work in Progress" tab that opens a menu on hover or tap. Pages ship an empty header. Every tab except the two Physical AI Index ones ends with "Things to discuss" (from `data/discussion.js`) and a meeting-notes box: under `bash tools/preview.sh`, a note typed there is written to `data/notes.js`.

## 3. Code logic

Pages stay at the root (their URLs are public); everything else is in folders. **Data and rendering are always separate files**, and **every calculation is in `js/engine/`** - page scripts only format.

```
*.html            one file per page
assets/           style.css, favicon, mark, logos/, vendor/katex/
data/             the database: every number and citation, no markup
  ledger.js         every table and row, with provenance and source (the Ledger)
  raw/              live boards saved exactly as served; sources.js lists them
                    (pai-sheet.js: the Physical AI Index team sheet, see section 4)
  physical-ai-index.js  the Physical AI Index architecture: layers, disciplines,
                    how the sheet's labels map onto them, columns placed by hand
  pilot-figures.js  figures shown under each Pilot Run block and on pointing at a benchmark name
                    (file, block, columns, caption, source)
  scope.js          the taxonomy: layer > domain > (group) > task > benchmarks
  ranking-robotics.js, ranking-cad.js   every knob of each index
  physical-index.js  the Physical Index components and weights
  physical-index-ranks.js  the deprecated rank-based Physical Index's domains
  discussion.js, todo.js, related.js, astra.js, notes.js, expected.js (baseline)
js/common/        on every page: site.js (header, the tabs), selfcheck.js, facts.js,
                  charts.js (SVG primitives), icons.js, discussion.js, notes.js
js/engine/        maths only, no data, no markup
  ranking-engine.js    the index: noise, weights, Bradley-Terry, drop-one, tau
  ranking-analysis.js  every worked example and count the pages explain it with
  physical-sum.js      the Physical Index: components scaled to their top, weighted sum
  physical-engine.js   the deprecated rank-based Physical Index (domain rankings only)
  pai-pilot.js         reads the Physical AI Index sheet: blocks, benchmarks, setups, totals, checks
  raw-sources.js       parses data/raw/ into Ledger rows when a page loads
js/pages/         one renderer per page (ledger.js = tasks.html; ranking.js = both indices);
                  bench-peek.js: a benchmark's figures in a panel on hover (both Physical AI Index tabs)
js/check/         checks.js: everything check.html runs
tools/            preview.sh, preview_server.py, fetch_raw.py (Python 3 standard library)
```

A page loads, in order: `selfcheck.js`, `site.js`, `facts.js`, shared code, `data/`, `data/raw/` + `raw-sources.js` (pages that use the Ledger), `js/engine/`, its page script, then discussion and notes.

Session notes for coding agents go in [`dev_logs_for_coding_agent/`](dev_logs_for_coding_agent/).

Key conventions the data follows:

- **Provenance over authorship.** Every record's `provenance` field (`benchmark` / `model` / `thirdParty` / `pending`) records who ran the evaluation, not who built the model - and drives the colour of every bar on the site.
- **One `resultGroups` entry is one table in one document.** Nothing is averaged across benchmarks; each chart plots exactly one published table.
- **One colour per lab, everywhere.** `organisations[*].color` (chosen to stay distinct, not copied from logos) is read by the Ledger, Charts and Ranking, with no transparency.
- **Scope boards explain themselves.** Each board in `data/scope.js` carries `plain` / `tasks` / `models` / `usage`, each node a `define`; the Scope tab shows them on hover (switchable).
- **The index compares, it never adds.** `js/engine/ranking-engine.js` turns each board into within-board pairwise outcomes (discounted by the board's sampling noise) and pools them with Bradley-Terry. Raw numbers from two boards are never summed; the "Raw mean" switch exists only to show why.
- **Sim and real are two views, not one list.** No score is assumed to predict the other, so the Ledger switches between them rather than blending.
- **A reason is written once and shown closed.** Why a table is out of an index lives only in `outOfIndex` (`data/ranking-*.js`); the Index tab and the Ledger both print it inside a closed `.why-more` box, next to the table's own `note`. The Scope directory does the same for `placed`.
- **No number without a `sourceUrl` you can open.** Anything computed rather than cited (e.g. cross-board percentiles) is marked as derived and coloured differently (`--violet`) so it never looks like a cited value.
- **Filters are faceted.** Every dropdown on the Ledger rebuilds from whatever the other filters still allow, so no combination can return an empty table.

See inline comments in `data/ledger.js` for the full record schema if you're adding a new benchmark result.

## 4. Numbers: where they come from, and how they are checked

- **Live boards are not transcribed.** Each is saved as served in `data/raw/<id>.js` (RoboChallenge Table30, Table30-v2, the CVPR and ICRA competitions, PAW-GEN-10, the RSS 2026 Post-Training challenge on WEB-1K tasks, RoboLab, the CAD boards Parametric CAD Bench, CAD Arena, BenchCAD (1.0 JSON and the 2.0 Core table), CADBench (MIT) and CADGenBench, 4DCodeBench, and the Embodied First Exam leaderboard (`exam.json`, Core view); a page holding several tables feeds each through `groups` in `data/raw/sources.js`). Boards with free-text entries (CADGenBench submissions) map them with `entrantPatterns`, `dropUnmapped` and `bestPerModel` (documented in `js/engine/raw-sources.js`). `js/engine/raw-sources.js` parses it into its Ledger table on load; the table in `data/ledger.js` keeps only the citation and `entrants` (board entry -> our model id, plus a variant or note). To update: Checks tab → "Download every raw source again" (under `bash tools/preview.sh`), or `python3 tools/fetch_raw.py`. A new board entry still appears, under an `unmapped` model, and the Checks tab lists it for mapping. Paper tables are still typed, each with its source.
- **The Physical AI Index team sheet is read, not transcribed.** It is not public, so `tools/fetch_raw.py` cannot download it: `data/raw/pai-sheet.js` holds its two tabs ("Physical AI Index 总览" and "Pilot Run") as read through the Google Sheets connector - cell values as the Sheets API serves them (minus who runs each benchmark: the site names no one), the merged block labels of row 1, the benchmark links of row 2, and when it was read. `js/engine/pai-pilot.js` maps the sheet's labels onto the architecture in `data/physical-ai-index.js`; a column with no block label is placed only by a `place` rule there, with its reason. To update, have a coding agent read the two tabs again into that file. The Checks tab's "Physical AI Index sheet" group lists what the sheet does not say cleanly (unlabelled columns, non-numeric scores, links that do not open).
- **Text never types a number the data can give.** Data text (discussion, TODO, index configs) writes `{namespace.key}` - e.g. `{robotics.heldOutPct:robochallenge-t30}`, `{ledger.best:libero}`, `{scope.boards}`; HTML writes `<span data-m="key">`; formulas quote config values as KaTeX macros (`\cfgprior`, `\cfgtol`, ...). `js/common/facts.js` fills them; the keys are listed at the top of that file and in `facts()` in `ranking-analysis.js`. A number written on purpose (a definition, a proposal, a quoted protocol fact) is marked `{!text}` in data or `<span data-fact>` in HTML.
- **Every page checks itself.** `js/common/selfcheck.js` reads the page's own text before any script runs; if it finds a typed number, a missing value or a script error, a red line appears at the foot of the page, linking to the Checks tab.
- **The Checks tab** (`check.html`) runs: data integrity (ids, sources, ranges, configs point at real tables); every formula printed on the Index pages re-implemented from its text and compared with the engine on every row, pair and board of both indices (noise, win share, weights, Bradley-Terry fixed point, index, drop-one refits, held-out accuracy, tau); worked examples against the index; raw sources (loaded, unedited, every entrant mapped, downloaded in the last 14 days); typed numbers in data text and in every page (http only); formulas in page scripts (http only); and what moved since the saved baseline (`data/expected.js`): Ledger rows, ranks and index, board weights, quoted numbers. "Save the current numbers as the baseline" accepts the current state.


### Manipulation benchmark inventory

Open **Internal Work in Progress → Mobile Manipulation Platforms**. Research data lives in `data/benchmark-landscape.js`, rendering in `js/pages/benchmark-landscape.js`, and page-specific styling in `assets/benchmark-landscape.css`. Separate tables cover Mobile/Loco and Dexterous manipulation, including asset suppliers/acquisition, deformable objects and articulated objects with count scope. Filter by domain or simulator, search across fields, optionally include adjacent references, and export the filtered rows as CSV. Source links and version caveats are stored per entry.
