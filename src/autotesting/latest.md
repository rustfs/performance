---
title: "RustFS Auto-testing — Functional Regression Lane (ft)"
canonical: "https://trust.rustfs.com/#autotesting"
source_repo: "https://github.com/rustfs/auto-testing"
latest_date: "2026-12-19"
license: "Apache-2.0"
---

# RustFS Auto-testing — Functional Regression Lane (ft)

- **Latest Report Date**: 2026-12-19
- **Suite Runs**: 4 (1 PASS, 3 FAIL)
- **Case Results**: 63/82 PASS (76.83%)
- **Verification Repository**: https://github.com/rustfs/auto-testing

## Suite Runs

| Suite | Result | Cases (Pass/Total) | Trigger | Commit |
| --- | --- | ---: | --- | --- |
| table | PASS | 7/7 | repository_dispatch | `9fb559f758` |
| validation | FAIL | 56/74 | repository_dispatch | `9fb559f758` |
| scanner-all-in-one | FAIL | — | repository_dispatch | `9fb559f758` |
| scanner-perf-gate | FAIL | 0/1 | repository_dispatch | `9fb559f758` |

## Case Details — table

| Case | Status | Detail |
| --- | --- | --- |
| TBL-101 | PASS | PyIcebergEndToEnd (context not recorded) |
| TBL-102 | PASS | EnableAndGetTableBucket (context not recorded) |
| TBL-103 | PASS | NamespaceAndTableCrud (context not recorded) |
| TBL-104 | PASS | ReservedPrefixProtection (context not recorded) |
| TBL-106 | PASS | CompatPrefixAndConfig (context not recorded) |
| TBL-107 | PASS | TableBucketListIsolation (context not recorded) |
| TBL-105 | PASS | CommitCasConflict (context not recorded) |

## Case Details — validation

| Case | Status | Detail |
| --- | --- | --- |
| pool.status | PASS | pool.status |
| pool.expand-and-rebalance | PASS | pool.expand-and-rebalance |
| pool.expansion-restart-persistence | PASS | pool.expansion-restart-persistence |
| pool.rebalance-stop-resume | PASS | pool.rebalance-stop-resume |
| pool.rebalance-live-io | PASS | pool.rebalance-live-io |
| pool.decommission | PASS | pool.decommission |
| pool.decommission-cancel-clear-resume | PASS | pool.decommission-cancel-clear-resume |
| pool.decommission-restart-recovery | PASS | pool.decommission-restart-recovery |
| pool.decommission-versioned-integrity | PASS | pool.decommission-versioned-integrity |
| pool.decommission-multipart-integrity | FAIL | pool.decommission-multipart-integrity |
| pool.decommission-live-io | PASS | pool.decommission-live-io |
| pool.retired-config-removal | PASS | pool.retired-config-removal |
| pool.operation-guards | PASS | pool.operation-guards |
| scanner.usage-convergence | PASS | scanner.usage-convergence |
| scanner.status-readiness | PASS | scanner.status-readiness |
| ilm.configuration-roundtrip | PASS | ilm.configuration-roundtrip |
| ilm.invalid-configuration | PASS | ilm.invalid-configuration |
| ilm.current-expiration | PASS | ilm.current-expiration |
| ilm.tag-filter-expiration | PASS | ilm.tag-filter-expiration |
| ilm.disabled-rule | PASS | ilm.disabled-rule |
| ilm.rule-removal | PASS | ilm.rule-removal |
| ilm.versioned-current-expiration | PASS | ilm.versioned-current-expiration |
| ilm.noncurrent-expiration | PASS | ilm.noncurrent-expiration |
| ilm.newer-noncurrent-retention | PASS | ilm.newer-noncurrent-retention |
| ilm.delete-all-versions | PASS | ilm.delete-all-versions |
| ilm.delete-marker-expiration | PASS | ilm.delete-marker-expiration |
| ilm.multipart-expiration | PASS | ilm.multipart-expiration |
| ilm.transition-and-restore | PASS | ilm.transition-and-restore |
| ilm.restart-persistence | PASS | ilm.restart-persistence |
| bucket-replication.source-versioning-required | PASS | bucket-replication.source-versioning-required |
| bucket-replication.target-versioning-required | PASS | bucket-replication.target-versioning-required |
| bucket-replication.configuration-roundtrip | FAIL | bucket-replication.configuration-roundtrip |
| bucket-replication.put-object | FAIL | bucket-replication.put-object |
| bucket-replication.sync-put-object | FAIL | bucket-replication.sync-put-object |
| bucket-replication.prefix-filter | FAIL | bucket-replication.prefix-filter |
| bucket-replication.tag-filter | FAIL | bucket-replication.tag-filter |
| bucket-replication.zero-byte-special-key | FAIL | bucket-replication.zero-byte-special-key |
| bucket-replication.multipart-object | FAIL | bucket-replication.multipart-object |
| bucket-replication.copy-object | FAIL | bucket-replication.copy-object |
| bucket-replication.delete-marker | FAIL | bucket-replication.delete-marker |
| bucket-replication.version-delete | FAIL | bucket-replication.version-delete |
| bucket-replication.existing-object-enabled | FAIL | bucket-replication.existing-object-enabled |
| bucket-replication.existing-object-disabled | FAIL | bucket-replication.existing-object-disabled |
| bucket-replication.target-check | FAIL | bucket-replication.target-check |
| bucket-replication.status-observability | FAIL | bucket-replication.status-observability |
| bucket-replication.outage-recovery | FAIL | bucket-replication.outage-recovery |
| bucket-replication.source-restart-recovery | FAIL | bucket-replication.source-restart-recovery |
| site-replication.unconfigured-info | PASS | site-replication.unconfigured-info |
| site-replication.invalid-credentials | PASS | site-replication.invalid-credentials |
| site-replication.add-and-info | PASS | site-replication.add-and-info |
| site-replication.status-observability | PASS | site-replication.status-observability |
| site-replication.bucket-create | PASS | site-replication.bucket-create |
| site-replication.object-bidirectional | PASS | site-replication.object-bidirectional |
| site-replication.versioning-metadata | PASS | site-replication.versioning-metadata |
| site-replication.lifecycle-expiry-toggle | PASS | site-replication.lifecycle-expiry-toggle |
| site-replication.bucket-policy-metadata | PASS | site-replication.bucket-policy-metadata |
| site-replication.object-tags | PASS | site-replication.object-tags |
| site-replication.delete-convergence | PASS | site-replication.delete-convergence |
| site-replication.iam-user-policy | PASS | site-replication.iam-user-policy |
| site-replication.iam-group-policy | PASS | site-replication.iam-group-policy |
| site-replication.service-account | PASS | site-replication.service-account |
| site-replication.peer-edit | PASS | site-replication.peer-edit |
| site-replication.resync | PASS | site-replication.resync |
| site-replication.outage-recovery | PASS | site-replication.outage-recovery |
| site-replication.restart-persistence | PASS | site-replication.restart-persistence |
| site-replication.remove-all | PASS | site-replication.remove-all |
| site-replication.service-account-rotation | PASS | site-replication.service-account-rotation |
| kms.sse-kms-round-trip | PASS | kms.sse-kms-round-trip |
| tiering.transition-and-restore | FAIL | tiering.transition-and-restore |
| events.delivery | PASS | events.delivery |
| audit.request-correlation | PASS | audit.request-correlation |
| iam.policy-enforcement | PASS | iam.policy-enforcement |
| oidc.login-and-session | PASS | oidc.login-and-session |
| s3.basic-object-round-trip | PASS | s3.basic-object-round-trip |

## Case Details — scanner-perf-gate

| Case | Status | Detail |
| --- | --- | --- |
| perf.scanner-impact-abba | FAIL | Dedicated performance hosts (--hosts / WARP_HOST) and nodes (--nodes / RUSTFS_NODES) are required |


---

---
title: "RustFS Auto-testing — Performance Gate Lane (pf)"
canonical: "https://trust.rustfs.com/#autotesting"
source_repo: "https://github.com/rustfs/auto-testing"
latest_date: "2026-12-18"
license: "Apache-2.0"
---

# RustFS Auto-testing — Performance Gate Lane (pf)

- **Latest Report Date**: 2026-12-18
- **Suite Runs**: 3 (2 PASS, 0 FAIL)
- **Case Results**: 60/60 PASS (100%)
- **Verification Repository**: https://github.com/rustfs/auto-testing

## Suite Runs

| Suite | Result | Cases (Pass/Total) | Trigger | Commit |
| --- | --- | ---: | --- | --- |
| performance | INCOMPLETE | — | repository_dispatch | `9e13f6f0d5` |
| performance | PASS | 30/30 | repository_dispatch | `9e13f6f0d5` |
| performance | PASS | 30/30 | repository_dispatch | `9fb559f758` |
