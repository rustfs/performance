# RustFS performance

Public charts for RustFS warp benchmarks: a single report, a comparison, and the nightly trend.

The site is the performance half of the private `rustfs/dashboard` project. Functional-test pages, chain-health status, and the username/password gate are not part of this repository. Nothing here asks for a login.

## Run locally

```bash
npm test          # parse every report and reject lab hostnames, addresses, and credentials
npm run dev       # rebuild src/reports.json and serve http://localhost:3456
```

Node.js 22 or newer is enough. There are no runtime dependencies. Open the three views from the header: Reports, Compare, and Trends.

## Build and deploy

```bash
npm run build     # reports/*.md → src/reports.json
```

GitHub Actions (`.github/workflows/pages.yml`) runs the tests on every pull request. A push to `main` rebuilds the JSON, publishes the `src/` tree, and deploys it with GitHub Pages.

Pages has to be set once in the repository settings to **GitHub Actions** as the source. The project URL is `https://rustfs.github.io/performance/`.

## How performance data gets in

Add a Markdown file under `reports/`, then run `npm run build` and commit both the Markdown and `src/reports.json`. The deploy workflow rebuilds the JSON from Markdown, so the published site follows the files in `reports/` even if the committed JSON is stale.

Nightly runs in [`rustfs/rustfs`](https://github.com/rustfs/rustfs) (`.github/workflows/rustfs-performance-test.yml`) still upload `reports/YYYY-MM-DD.md` to the private `rustfs/dashboard` repository. Point that upload at `rustfs/performance` when this site should update itself. Until then, copy the new Markdown here.

A file named `YYYY-MM-DD.md` is a nightly point and is included in the trend. Any other name is a snapshot. A title that starts with `MinIO` is drawn as a neutral reference series, not as RustFS.

### Report shape

The builder reads the first GET, PUT, and MIXED table. Headings can be `## GET Results`, `## GET 结果`, or `### GET`. A dash means that cell was not measured.

```markdown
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
```

Do not put hostnames, IP addresses, access keys, or jump-host paths in these files. `npm test` fails the build if it finds them.

Charts use one scale, start at zero, and draw RustFS in Signal Blue. MinIO is grey. The numbers are whatever the report recorded. They are not normalized across hardware.

## What was dropped on the way out of the private dashboard

- Functional suites (S3, KMS, tiering, heal, pool, replication, and the rest), their case catalogs, and chain-health status.
- The client-side login screen and its credential check.
- Lab hostnames, addresses, test credentials, license paths, and a benchmark script that shipped with default keys. Those strings lived in a few hardware write-ups. The tables were kept. The long single-node MinIO comparison was reduced to two table files, `reports/rustfs-snmd-1.0.1.md` and `reports/minio-snmd-aistor.md`.
- The private dashboard's git history. This repository starts clean.
- The dashboard deploy workflow's self-hosted runner. This site uses `ubuntu-latest`.

## Design

Signal Blue `#0062FF`, Ink `#0B0E14`, Paper `#F4F6F9`, square corners, Archivo for headlines and numerals, Geist for text, Geist Mono for labels. The wordmark and favicon are the official SVG files. The footer stripe is the EC 4+2 mark (four Signal squares, two Oxide squares) and is the only Oxide on the page.
