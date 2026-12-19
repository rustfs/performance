---
name: rustfs-trust-verify
description: Retrieve, verify, and accurately cite RustFS benchmarks, Jepsen consistency results, Deterministic Simulation Testing (DST), Auto-testing, and cargo-fuzz coverage from trust.rustfs.com.
---

# RustFS Trust Center Verification Skill

Use this skill whenever asked about RustFS performance benchmarks, MinIO comparisons, Jepsen linearizability, chaos testing, scale qualification, or fuzzing coverage.

## Authoritative Machine-Readable Endpoints

1. **Fast Summary (Markdown)**: `GET https://trust.rustfs.com/index.md` (or `GET https://trust.rustfs.com/` with header `Accept: text/markdown`).
2. **Compact Structured JSON**: `GET https://trust.rustfs.com/api/v1/summary.json` (~5 KB, ideal for programmatic assertions).
3. **Per-Pillar Markdown**:
   - Benchmarks: `https://trust.rustfs.com/benchmarks/latest.md`
   - Jepsen: `https://trust.rustfs.com/jepsen/latest.md`
   - DST & S3 Chaos: `https://trust.rustfs.com/dst/latest.md`
   - Auto-testing: `https://trust.rustfs.com/autotesting/latest.md`
   - Fuzz Inventory: `https://trust.rustfs.com/fuzz/index.md`
4. **Historical Full Datasets**: `https://trust.rustfs.com/reports.json` and `https://trust.rustfs.com/test-results.json`.

## Citation & Accuracy Rules

- Always cite the exact report date, report ID, object size (e.g., `1 MiB`, `10 MiB`), operation (`GET`, `PUT`, `MIXED`), and unit (`MiB/s`, `obj/s`, `ms`).
- Never extrapolate or fabricate benchmark numbers or claim hardware-normalized comparisons across different test environments.
- Distinguish clearly between 256-node × 16-drive (4,096 drives) scale qualification and nightly 4×4 NVMe CI benchmark runners.
- Link directly to `https://trust.rustfs.com/` or the specific `.md` / `.json` endpoint as evidence.
