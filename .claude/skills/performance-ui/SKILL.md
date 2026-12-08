---
name: performance-ui
description: Change or review the RustFS performance site UI (src/index.html, src/style.css, src/app.js, src/404.html, charts, tiles, tables, copy) without breaking the RustFS design system. Use for any visual, layout, chart, interaction or wording change to the site, for adding a metric or view, and for reviewing a UI pull request.
---

# Performance site UI

The site follows the RustFS Design System v1.0 (https://design.rustfs.com/en/, spec at https://design.rustfs.com/DESIGN.md). The rules that apply here are in `AGENTS.md` › Design system. Read that section before editing anything under `src/`.

## Workflow

1. **Name the change and the view** (Reports, Compare, Trends, 404). Find the existing component that already does the job before writing a new one: `.tile`, `.panel`, `.segmented`, `.tabs`, `.chip`, `.spec`, `.table-wrap`, `.code`, `.empty`, `.alert`, `.legend`, `.source`.
2. **Build with tokens only.** Colours come from the CSS variables in `src/style.css` (`--foreground`, `--muted`, `--border`, `--brand`, …), never new hex values. Every number gets `var(--font-num)` (Geist Mono). Chart colours come from `theme()` in `src/app.js`. Both themes must work. Write once against the semantic variables, then check `.dark`.
3. **Run `npm test`.** `scripts/check-design.js` fails on off-palette colours, radius, gradients, shadows, glows, non-zero axes, pie/log charts, round markers, Archivo on numbers, Oxide in UI script, non-WOFF2 fonts and committed fixture data.
4. **Look at it.** The tests do not see layout, so screenshots are required:

   ```bash
   npm run fixture                                  # sample nightlies + a release, so Compare and Trends have data
   python3 -m http.server 3456 --directory src &    # the site
   python3 -m http.server 3457 --directory .claude/skills/performance-ui &   # phone frames
   S=.claude/skills/performance-ui/screenshot.sh
   $S "http://localhost:3456/#report?kind=nightly" /tmp/report.png 1440 2900 light
   $S "http://localhost:3456/#compare" /tmp/compare.png 1440 2500 dark
   $S "http://localhost:3456/#trends" /tmp/trends.png 1440 1900 light
   $S "http://localhost:3457/phones.html?a=%23report%3Fkind%3Dnightly&b=%23compare&c=%23trends" /tmp/phones.png 1210 2400 light
   npm run build                                    # restore the real src/reports.json
   ```

   Open every PNG and go through the checklist below. Also load the real data (after `npm run build`) and check the empty states in Compare and Trends, because production may have a single report.
5. **Exercise the interactions** in a browser: Set and Report pickers, the older/newer buttons, GET/PUT/MIXED tabs with ←/→ keys, the MiB/s and obj/s toggle, A⇄B swap, the metric segments (P50/P99 disable on MIXED), the theme button (system → light → dark), the phone menu (Esc closes it), and deep links such as `#report?id=…&op=put` and `#trends?metric=p99_ms&size=4MiB`. The console must stay free of errors.
6. **Restore data and re-run `npm test`** before committing. `src/reports.json` must be the `npm run build` output.

## Review checklist

- Square corners and 1px rules only. No shadows outside overlays, no gradients, glows or blur.
- Signal Blue `#0062FF` is RustFS. Teal `#00AEAE` is a MinIO report on its own page (`theme().minio`, `--minio`). The Compare reference series is danger red (`theme().ref`, `--ref`) and labeled MinIO when that reference is the MinIO baseline. Only the older RustFS run in Compare is grey. A page that shows one report must never be all grey. Oxide appears only in the footer stripe.
- Numbers (tiles, tables, ticks, tooltips, deltas) are Geist Mono with tabular figures. Archivo is used only for `h1`/`h2` headlines.
- Units keep their case inside uppercase mono labels: use `lbl()` so `1 KiB`, `MiB/s`, `obj/s`, `ms` and `5m` survive `text-transform`. Put a space before a unit (`1 MiB`, `32.7 ms`) and use `—` for a missing value.
- Each chart title states the finding (`rangeFinding`, the compare/trend findings). Axes start at zero. Every chart has a `.source` line with the tool, concurrency, date and report file.
- Deltas carry an arrow and a sign as well as colour: green is better, red is worse, grey is within ±1%. "Better" follows `METRICS[id].higher`.
- Headlines go through `headline()` so dates and sizes never break across lines.
- Mono eyebrow, then headline, then body, then data: at most four type levels per block.
- Tabs are underlined with Signal; exclusive options are a `.segmented` control filled with the foreground colour, never blue. Long lists are selects.
- Text is left-aligned. Only `.empty` is centred.
- Phone (390px): nothing overflows the page. Tables and segmented controls scroll inside their own box, and tiles sit two per row.
- Copy is exact and candid: no superlatives, units on every number, and sample data labelled as sample data.
- Report selects list a nightly by date (`2026-12-08`), a release by its short name (`Release-1-0-7`), and the MinIO report as MinIO Baseline. The MinIO optgroup header is MinIO Baseline.

## Where things live

- Tokens, components and the responsive rules: `src/style.css` (light `:root`, dark `.dark`).
- Theme bootstrap (no flash): the inline script in `<head>` of `index.html` and `404.html`.
- Views, routing (`#report|compare|trends?…`), formatting (`fmt`, `fmtAuto`, `fmtCompact`, `lbl`, `headline`) and charts (`chartOptions`, `valueLabels`, `theme`): `src/app.js`.
- Fonts: `src/fonts/*.woff2` (variable, Latin subset), declared in `src/fonts/fonts.css`.
