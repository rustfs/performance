---
title: "RustFS Trust Center — Scale, Reliability & Performance Verification"
description: "Open, reproducible verification data for RustFS across 256 nodes and 4,096 drives: Jepsen consistency, Warp S3 benchmarks, DST & S3 Chaos, Auto-testing, and 33 cargo-fuzz targets."
canonical: "https://trust.rustfs.com/"
agent_view: "https://trust.rustfs.com/agent/"
llms_txt: "https://trust.rustfs.com/llms.txt"
llms_full_txt: "https://trust.rustfs.com/llms-full.txt"
api_summary: "https://trust.rustfs.com/api/v1/summary.json"
updated: "2026-12-19"
license: "Apache-2.0"
---

# RustFS Trust Center

> Public, reproducible verification portal for RustFS (Apache 2.0 Rust-native S3-compatible distributed object storage). Scale-qualified up to 256 nodes × 16 drives (4,096 drives).

## Latest Verified Snapshot

- **Latest Data Date**: 2026-12-19
- **Benchmark Reports Published**: 14 (latest: `2026-12-18`, peak GET 4148.7 MiB/s at 8MiB, peak PUT 1679.3 MiB/s at 16MiB)
- **Jepsen Consistency Suite**: 2026-12-18 — 0/1 suite runs PASS
- **Deterministic Simulation Testing (DST)**: 2026-12-19 — 4/4 suite runs PASS
- **Auto-testing (Functional / Perf Gate)**: FT 2026-12-19 (1/4 PASS), PF 2026-12-18 (2/3 PASS)
- **Continuous Fuzzing**: 33 `cargo-fuzz` targets across protocol, auth, storage, metadata, lifecycle, security, and healing

## Machine-Readable Endpoints

- [Agent Mode Interactive Reader](https://trust.rustfs.com/agent/)
- [LLMs Index (llms.txt)](https://trust.rustfs.com/llms.txt)
- [Full Verification Corpus (llms-full.txt)](https://trust.rustfs.com/llms-full.txt)
- [Compact JSON Summary API](https://trust.rustfs.com/api/v1/summary.json)
- [Latest Warp Benchmarks (Markdown)](https://trust.rustfs.com/benchmarks/latest.md)
- [Latest Jepsen Verification (Markdown)](https://trust.rustfs.com/jepsen/latest.md)
- [Latest DST & S3 Chaos (Markdown)](https://trust.rustfs.com/dst/latest.md)
- [Latest Auto-testing Results (Markdown)](https://trust.rustfs.com/autotesting/latest.md)
- [Fuzz Target Inventory (Markdown)](https://trust.rustfs.com/fuzz/index.md)
- [Full Benchmark History JSON](https://trust.rustfs.com/reports.json)
- [Full Daily Test History JSON](https://trust.rustfs.com/test-results.json)
- [Printable Executive PDF](https://trust.rustfs.com/downloads/rustfs-trust-report.pdf)

## Content Negotiation

Request any route with `Accept: text/markdown` to receive clean Markdown directly:

```bash
curl -H "Accept: text/markdown" https://trust.rustfs.com/
curl -s https://trust.rustfs.com/api/v1/summary.json
```

## RustFS Ecosystem

- [RustFS Main Website](https://rustfs.com/) · [Agent View](https://rustfs.com/agent/) · [llms.txt](https://rustfs.com/llms.txt)
- [RustFS Documentation](https://docs.rustfs.com/en)
- [RustFS Design System for Agents](https://design.rustfs.com/en/agents/)
