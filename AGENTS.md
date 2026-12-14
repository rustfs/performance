# AGENTS.md

Guidance for anyone, human or agent, changing this repository. `README.md` covers the data pipeline and deployment. This file holds the rules that keep the site correct and on-brand.

## Project

A static, public site for RustFS warp benchmarks and daily performance, functional, Jepsen, and DST results. `reports/*.md` and `reports/{pf,ft,jespen,dst}/YYYY-MM-DD.md` → `node build.js` → `src/reports.json` and `src/test-results.json` → `src/index.html` + `src/app.js` (vanilla JS, Chart.js 4 in `src/vendor/`) + `src/style.css`. The Jepsen directory is spelled `jespen`. There is no framework and no bundler. Keep it that way unless the maintainers decide otherwise.

```bash
npm test          # parser tests + lab-secret scan + design-system checks
npm run build     # reports/*.md and reports/{pf,ft,jespen,dst}/*.md → src/*.json
npm run dev       # build and serve http://localhost:3456
npm run fixture   # sample data for UI checks (run `npm run build` afterwards)
```

## Hard rules

- `npm test` must pass. It runs `scripts/check-reports.js` (no hostnames, addresses or credentials outside `reports/`) and `scripts/check-design.js` (design rules below). Do not weaken either check to make a change pass. Fix the change.
- Report Markdown is English only. Never invent benchmark numbers, environments or version output.
- `src/reports.json` and `src/test-results.json` in a commit are always the output of `npm run build`, never `npm run fixture` data.
- Report selects (Reports, Compare A/B, Reference) and the Compare A/B column headers use a short label: a nightly is its date (`2026-12-08`), a release is `Release-` plus its version with dots turned into dashes (`Release-1-0-7`, `Release-1-0-5-preview-1`), falling back to a `Release*` file name, and the MinIO report is `MinIO Baseline`. The file name stays `minio-baseline`. Optgroup headers are Nightly build, Release, and MinIO Baseline.

## Design system

The site implements the RustFS Design System v1.0: https://design.rustfs.com/en/, machine-readable spec https://design.rustfs.com/DESIGN.md (Web & UI: `/en/web/`, data viz: `/en/dataviz/`). When this file and the spec disagree, the spec wins and this file should be updated. For any UI change, follow the project skill `.claude/skills/performance-ui/SKILL.md`, which covers the workflow, screenshots and review checklist.

**Shape and depth.** Every corner is square (radius 0). Layers are separated by 1px borders and tonal surfaces. No drop shadows (overlays only, via `--overlay-shadow`), gradients, glows, blur or glassmorphism.

**Colour.** Use only the token colours defined at the top of `src/style.css` and in `theme()` in `src/app.js`. Signal Blue `#0062FF` is the only brand blue and always means RustFS. A MinIO report viewed on its own uses Teal `#00AEAE` (chart-3, `--minio`) in its charts, chip and legend, never grey and never blue. On Compare, the reference series uses danger red (`--ref`) and is labeled, so the colour is not the only cue; the MinIO baseline's series label is MinIO. The older RustFS run is a strong neutral grey ("before"). Oxide `#FF5E14` appears once, in the footer EC 4+2 stripe; it is never used in charts, for errors or for emphasis. Status colours (success, warning, danger) always come with text or an arrow, never colour alone. Light and dark themes both use the semantic variables (`--foreground`, `--muted`, `--border`, `--card`, …), so never hard-code a light-only value.

**Type.**
- Archivo at 112% width is used **only for `h1`/`h2` headlines**.
- Geist is used for body and interface text.
- Geist Mono is used for labels (uppercase, 0.08em tracking) and **for every number**: tiles, tables, chart ticks, tooltips and deltas, through `--font-num`. Monospaced digits all have the same width, so columns line up.
- Units keep their exact case inside uppercase labels (`lbl()`): `KiB`/`MiB`/`GiB`, `MiB/s`, `obj/s`, `ms`. Put a space before a unit, write dates in ISO form, and use `—` for a missing value.
- Fonts are variable WOFF2 files in `src/fonts/`. Do not add static TTF instances, since one weight renders every other weight wrong.

**Charts.**
- Bars and lines start at zero, and there are no log axes.
- Every chart in a set uses the same zero-based scale.
- No pie, doughnut, radar or 3D charts, and no rounded bars.
- Markers are square.
- The panel title states the finding, and a `.source` line gives the tool, concurrency, date and report file.
- Latency percentiles use the report's own hue: RustFS uses Signal tints (P50 dashed light tint, P90 Signal, P99 deep tint), and MinIO uses Teal at 40%/60%/100% opacity.
- Trends use one slot per calendar day, so a missing night is a visible gap.

**Components.** Reuse the existing ones: `.tile`, `.panel`, `.tabs` (2px Signal underline), `.segmented` (selected segment filled with the foreground colour, never blue), `.select`, `.chip`, `.spec`, `.table-wrap` (mono uppercase headers, right-aligned tabular numbers, 40px rows, no zebra stripes), `.code` (always Ink, with a copy button), `.empty` (dashed border, outline shard matrix, one action), `.alert`. Icons are drawn on a 24px grid with a 1.5px stroke, square caps and `currentColor`. Use the official wordmark SVGs only; never type "RUSTFS" as text.

**Layout.** 1240px container with `clamp(16px, 4.2vw, 64px)` gutters, a sticky 64px header with a 1px rule, and a control strip under it. Each page head runs mono eyebrow → headline → lede. Text is left-aligned; only empty states are centred. At 390px nothing may overflow the page: tables and segmented controls scroll inside their own box, and the nav collapses into a menu of 48px rows.

**Motion.** Use 80/150/240ms transitions with `cubic-bezier(0.2, 0, 0, 1)`. Nothing bounces. Honour `prefers-reduced-motion`; Chart.js animation is turned off there as well.

**Copy.** Use sentence case, exact numbers with units, and no superlatives ("fastest", "best"). Label sample data as sample data. Error text says what happened and how to fix it.

**Accessibility.** Tabs use `role="tab"` and `aria-selected`, and segmented controls use `role="radio"` and `aria-checked`, with roving tabindex and arrow keys. Every focusable element shows a 2px Signal focus ring. Each chart canvas gets an `aria-label` with its finding, and the table below it carries the data.

## Before opening a pull request

1. `npm test` passes and both generated JSON files are the build output.
2. For UI changes, take screenshots per the `performance-ui` skill: desktop in light and dark, phones at 390px, plus the empty states with the real data. Look at every one.
3. Describe what changed and how it was checked. Mention anything left unverified.
