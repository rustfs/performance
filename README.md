# RustFS performance

Public charts for RustFS warp benchmarks: a single report, a comparison, and the nightly trend.

The site is the performance half of the private `rustfs/dashboard` project. Functional-test pages, chain-health status, and the username/password gate are not part of this repository. Nothing here asks for a login.

## Run locally

```bash
npm test          # parse every report and reject lab hostnames, addresses, and credentials
npm run dev       # rebuild src/reports.json and serve http://localhost:3456
```

Node.js 22 or newer is enough locally. CI uses Node.js 24. Open the three views from the header: Reports, Compare, and Trends.

## Build and deploy

```bash
npm ci
npm test
npm run build     # reports/*.md → src/reports.json
```

Deployment follows [rustfs/rustfs.com](https://github.com/rustfs/rustfs.com) `.github/workflows/deploy.yml`. Pull requests run `npm ci`, `npm test`, and `npm run build`. A push to `main`, or a manual run from the Actions tab on `main`, does that again, copies `src/` to `dist/`, checks `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, runs `npx wrangler whoami`, then `npx wrangler deploy`. Wrangler is the devDependency in this repo (`wrangler` 4.114.0), not `cloudflare/wrangler-action`.

The first successful deploy creates the Worker `rustfs-performance`. Unknown paths serve `404.html` (`not_found_handling: 404-page`). Report links use hashes, so they stay on `index.html`.

Add the two names as GitHub Actions repository secrets. Do not commit the token or the account id. There is no IndexNow step and no sitemap.

After the secrets exist, the workers.dev hostname is `https://rustfs-performance.<account-subdomain>.workers.dev`. Attach `performance.rustfs.com` in the Cloudflare dashboard under the Worker's **Domains & Routes** only when the `rustfs.com` zone is on the same account. Cloudflare then creates the proxied DNS record.

## How performance data gets in

Add a Markdown file under `reports/`, then run `npm run build` and commit both the Markdown and `src/reports.json`. The deploy workflow rebuilds the JSON from Markdown, so the published site follows the files in `reports/` even if the committed JSON is stale.

Nightly runs in [`rustfs/rustfs`](https://github.com/rustfs/rustfs) (`.github/workflows/rustfs-performance-test.yml`) still upload `reports/YYYY-MM-DD.md` to the private `rustfs/dashboard` repository. Point that upload at `rustfs/performance` when this site should update itself. Until then, copy the new Markdown here.

The Reports page groups files with the Set selector:

- `YYYY-MM-DD.md` is **Nightly build**, and those points are the trend.
- Any other RustFS file is **Release**.
- A title that starts with `MinIO` is **MinIO Baseline**, drawn in Teal.

### Report shape

The builder reads the first GET, PUT, and MIXED table. Headings can be `## GET Results`, `## GET 结果`, or `### GET`. A dash means that cell was not measured.

````markdown
# RustFS nightly build performance testing report

- **Date**: 2026-08-28
- **Run**: https://github.com/rustfs/rustfs/actions/runs/123
- **Environment**: 4-node cluster, concurrency 64, round 5m
- **Concurrency**: 64
- **Duration**: 5m

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1MiB | 5590.95 MiB/s | 5590.95 | 11.4ms | 11.2ms | 14.7ms | 18.1ms | 9ms | 15ms | 226ms |

## PUT Results

(same columns)

## MIXED Results

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
| --- | --- | --- | --- | --- |
| 1MiB | 396.93 MiB/s | 661.51 | 50.4ms | 323.5ms |

## Version info

```text
rustfs @759e104
build time   : 2026-08-29 16:27:30 +00:00
build profile: release
build os     : linux-x86_64
rust version : rustc 1.98.0 (88d9e12ae 2026-08-18)
rust channel : stable-x86_64-unknown-linux-gnu
git branch   : main
git commit   : 759e1041bd47d26b6e5f5d1a321ed076d15b7f33
git tag      :
git status   :
```
````

`## Version info` is optional. A numbered heading such as `## 1. Version info` is the same section. Put the command output in one or more fenced blocks (or as plain text) under that heading and stop at the next heading. The page copies that section into the Version info code block and does not keep a separate version table. `## RustFS version` is accepted as the same section. If the heading is missing, the page says "Version info not recorded for this run."

Every file in `reports/` must be English. `npm test` fails if a report contains CJK characters. Keep numbers, units, and the table layout unchanged when translating a report.

The nightly workflow in `rustfs/rustfs` (`.github/workflows/rustfs-performance-test.yml`) collects `rustfs --version`. Point its report upload at `repos/rustfs/performance/contents/reports/<date>.md` and place that output under `## Version info`.

Do not put hostnames, IP addresses, access keys, or jump-host paths in these files. `npm test` fails the build if it finds them outside `reports/`.

Charts use one scale, start at zero, and draw RustFS in Signal Blue. MinIO is Teal. The numbers are whatever the report recorded. They are not normalized across hardware.

## What was dropped on the way out of the private dashboard

- Functional suites (S3, KMS, tiering, heal, pool, replication, and the rest), their case catalogs, and chain-health status.
- The client-side login screen and its credential check.
- Lab hostnames, addresses, test credentials, license paths, and a benchmark script that shipped with default keys. Those strings lived in a few hardware write-ups. The tables were kept. The long single-node MinIO comparison was reduced to two table files, `reports/rustfs-snmd-1.0.1.md` and `reports/minio-snmd-aistor.md`.
- The private dashboard's git history. This repository starts clean.
- The dashboard deploy workflow's self-hosted runner. This site uses `ubuntu-latest`.

## Design

The rules that keep the site on-brand are in [`AGENTS.md`](AGENTS.md), and `npm test` enforces them through `scripts/check-design.js`. For UI changes, follow `.claude/skills/performance-ui/SKILL.md`: run `npm run fixture` for sample data, take screenshots in light, dark and at phone width, then run `npm run build` to restore the real index.

The site follows the RustFS Design System v1.0 ([design.rustfs.com](https://design.rustfs.com/en/), `DESIGN.md`). It uses Signal Blue `#0062FF`, Ink `#0B0E14` and Paper `#F4F6F9`, with square corners, 1px rules and no shadows. Light and dark themes come from the design system's semantic tokens. The header icon cycles through system, light and dark, and the choice is stored in `localStorage` (`rfs-theme`).

- Type: Archivo at 112% width for headlines, Geist for text, and Geist Mono for labels and **every number** (KPI tiles, tables, chart ticks, tooltips, deltas). Geist Mono's digits all have the same width, so columns line up. Fonts are variable WOFF2 files (Latin subset) in `src/fonts/`.
- Charts use one zero-based scale. Panel titles state the finding, and every chart carries a source line (tool, concurrency, date, report file). RustFS is Signal Blue and MinIO is Teal (`#00AEAE`, chart-3) in every view. The older RustFS run in Compare is a strong neutral grey. Latency percentiles use tints of the report's own colour (P50 dashed).
- Trends plot one slot per calendar day, so a night without a report shows as a gap in the line.
- Controls follow the guide: underline tabs for GET / PUT / MIXED, segmented controls with a foreground fill for exclusive options, and selects for long lists.
- The wordmark and favicon are the official SVG files. The footer stripe is the EC 4+2 mark (four Signal squares, two Oxide squares) and is the only Oxide on the page.
