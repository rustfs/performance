# RustFS performance

Public charts for RustFS warp benchmarks: a single report, a comparison, and the nightly trend.

The site is the performance half of the private `rustfs/dashboard` project. Functional-test pages, chain-health status, and the username/password gate are not part of this repository. Nothing here asks for a login.

## Run locally

```bash
npm test          # parse every report and reject lab hostnames, addresses, and credentials
npm run dev       # rebuild src/reports.json and serve http://localhost:3456
```

Node.js 22 or newer is enough locally. CI uses Node.js 24, the same major as [docs.rustfs.com](https://github.com/rustfs/docs.rustfs.com). Open the three views from the header: Reports, Compare, and Trends.

## Build and deploy

```bash
npm ci
npm test
npm run build     # reports/*.md → src/reports.json
```

GitHub Actions (`.github/workflows/deploy.yml`) runs those commands on pull requests and on pushes to `main`. A push to `main`, or a manual run of that workflow, also copies `src/` to `dist/` and deploys `dist/` as the static assets of the Cloudflare Worker `rustfs-performance`.

The Worker is created by the first successful `wrangler deploy`. It is not created by committing `wrangler.jsonc`. The workflow reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from GitHub Actions secrets. Do not commit either value.

This is not a GitHub Pages site. `docs.rustfs.com` is different: its committed workflow uploads `dist/public/` to Aliyun OSS, and its `wrangler.jsonc` is generated at build time and gitignored. This repository commits `wrangler.jsonc` and deploys only to Cloudflare. There is no pull-request preview deployment.

After the secrets exist, the workers.dev hostname is `https://rustfs-performance.<account-subdomain>.workers.dev`. A custom hostname such as `performance.rustfs.com` is attached in the Cloudflare dashboard, the same way `docs.rustfs.com` is attached to the docs Worker. The `rustfs.com` zone has to be on that same Cloudflare account; adding the custom domain creates the proxied DNS record.

## How performance data gets in

Add a Markdown file under `reports/`, then run `npm run build` and commit both the Markdown and `src/reports.json`. The deploy workflow rebuilds the JSON from Markdown, so the published site follows the files in `reports/` even if the committed JSON is stale.

Nightly runs in [`rustfs/rustfs`](https://github.com/rustfs/rustfs) (`.github/workflows/rustfs-performance-test.yml`) still upload `reports/YYYY-MM-DD.md` to the private `rustfs/dashboard` repository. Point that upload at `rustfs/performance` when this site should update itself. Until then, copy the new Markdown here.

The Reports page groups files with the Set selector:

- `YYYY-MM-DD.md` is **Nightly build**, and those points are the trend.
- Any other RustFS file is **Release**.
- A title that starts with `MinIO` is **MinIO Baseline**, drawn in neutral grey.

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

## RustFS version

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

The sample version above is the real `rustfs --version` text from `reports/2026-08-29.md`.

`## RustFS version` is optional. Paste the stdout of `rustfs --version` and nothing else. The page shows that block when the fence starts with `rustfs` and includes `build time` or `git commit`. It does not fill in a version from a package name or a commit mentioned in prose.

The nightly workflow in `rustfs/rustfs` (`.github/workflows/rustfs-performance-test.yml`) already collects this. "Collect RustFS version info" runs `rustfs --version`, and "Upload report to dashboard" appends the `## RustFS version` fence to `reports/YYYY-MM-DD.md` before the contents API PUT. That PUT still targets `repos/rustfs/dashboard/contents/reports/<date>.md`. Future nightlies on this site include the version once that same step writes `repos/rustfs/performance/contents/reports/<date>.md`.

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
