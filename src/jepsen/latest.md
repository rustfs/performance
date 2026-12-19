---
title: "RustFS Jepsen Distributed Consistency & Expansion Verification"
canonical: "https://trust.rustfs.com/#jepsen"
source_repo: "https://github.com/rustfs/jepsen"
latest_date: "2026-12-18"
license: "Apache-2.0"
---

# RustFS Jepsen Distributed Consistency & Expansion Verification

- **Latest Report Date**: 2026-12-18
- **Suite Runs**: 1 (0 PASS, 1 FAIL)
- **Case Results**: 30/46 PASS (65.22%)
- **Verification Repository**: https://github.com/rustfs/jepsen

## Suite Runs

| Suite | Result | Cases (Pass/Total) | Trigger | Commit |
| --- | --- | ---: | --- | --- |
| expansion-gate | FAIL | 30/46 | workflow_run | `538ed15be6` |

## Case Details — expansion-gate

| Case | Status | Detail |
| --- | --- | --- |
| 1x1-cold-append | PASS | checker valid |
| 1x1-cold-snsd-mixed-width | PASS | checker valid |
| 1x1-hot-append | FAIL | checker invalid |
| 1x1-hot-snsd-mixed-width | PASS | checker valid |
| 1x2-cold-append | UNKNOWN | checker result unknown |
| 1x2-hot-append | PASS | checker valid |
| 1x4-cold-append | PASS | checker valid |
| 1x4-cold-shape-1x4-2x2 | PASS | checker valid |
| 1x4-cold-startup-1x2 | PASS | checker valid |
| 1x4-cold-startup-1x3 | PASS | checker valid |
| 1x4-hot-append | PASS | checker valid |
| 1x4-hot-shape-1x4-2x2 | FAIL | checker invalid |
| 2x2-cold-append | FAIL | checker invalid |
| 2x2-cold-startup-2x1 | PASS | checker valid |
| 2x2-hot-append | FAIL | checker invalid |
| 2x2-hot-direct-append | FAIL | checker invalid |
| 2x4-cold-mixed-width | PASS | checker valid |
| 2x4-cold-parity-capacity | PASS | checker valid |
| 2x4-cold-stripe-width-drift | PASS | checker valid |
| 2x4-hot-mixed-width | PASS | checker valid |
| 2x4-hot-parity-capacity | PASS | checker valid |
| 2x4-hot-stripe-width-drift | PASS | checker valid |
| 3x2-cold-append | FAIL | checker invalid |
| 3x2-cold-parity-drift | PASS | checker valid |
| 3x2-cold-retained-ec-drift | PASS | checker valid |
| 3x2-cold-startup-3x1 | PASS | checker valid |
| 3x2-cold-startup-low-parity | PASS | checker valid |
| 3x2-cold-startup-zero-parity | PASS | checker valid |
| 3x2-hot-append | FAIL | checker invalid |
| 3x2-hot-fault-config-write-ro | FAIL | checker invalid |
| 3x2-hot-fault-peer-commit-drop | FAIL | checker invalid |
| 3x2-hot-fault-retry-idempotency | FAIL | checker invalid |
| 3x2-hot-parity-drift | PASS | checker valid |
| 3x2-hot-retained-ec-drift | PASS | checker valid |
| equivalence 1x1-append | FAIL | hot and cold results differ |
| equivalence 1x1-snsd-mixed-width | PASS | hot and cold results match |
| equivalence 1x2-append | FAIL | hot and cold results differ |
| equivalence 1x4-append | PASS | hot and cold results match |
| equivalence 1x4-shape-1x4-2x2 | FAIL | hot and cold results differ |
| equivalence 2x2-append | FAIL | hot and cold results differ |
| equivalence 2x4-mixed-width | PASS | hot and cold results match |
| equivalence 2x4-parity-capacity | PASS | hot and cold results match |
| equivalence 2x4-stripe-width-drift | PASS | hot and cold results match |
| equivalence 3x2-append | FAIL | hot and cold results differ |
| equivalence 3x2-parity-drift | PASS | hot and cold results match |
| equivalence 3x2-retained-ec-drift | PASS | hot and cold results match |
