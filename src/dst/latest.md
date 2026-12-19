---
title: "RustFS Deterministic Simulation Testing (DST) & S3 Chaos"
canonical: "https://trust.rustfs.com/#s3chaos"
source_repo: "https://github.com/rustfs/dst"
latest_date: "2026-12-19"
license: "Apache-2.0"
---

# RustFS Deterministic Simulation Testing (DST) & S3 Chaos

- **Latest Report Date**: 2026-12-19
- **Suite Runs**: 4 (4 PASS, 0 FAIL)
- **Case Results**: 28/28 PASS (100%)
- **Verification Repository**: https://github.com/rustfs/dst

## Suite Runs

| Suite | Result | Cases (Pass/Total) | Trigger | Commit |
| --- | --- | ---: | --- | --- |
| production-ecstore | PASS | 7/7 | push | `e64cd76ce6` |
| production-ecstore | PASS | 7/7 | schedule | `2203d88182` |
| production-ecstore | PASS | 7/7 | push | `2203d88182` |
| production-ecstore | PASS | 7/7 | push | `6c0fa8d63a` |

## Case Details — production-ecstore

| Case | Status | Detail |
| --- | --- | --- |
| dst_prod_test1_quorum_put_get_delete_offline_and_enospc | PASS | passed |
| dst_prod_test2_physical_bitrot_highwayhash_detect_reconstruct_and_heal | PASS | passed |
| dst_prod_test3_alice_power_loss_crash_consistency_old_or_new_never_mixed | PASS | passed |
| dst_prod_test4_deterministic_multiseed_concurrent_chaos_and_replay_equivalence | PASS | passed |
| dst_prod_test5_multipart_commit_crash_cutpoints_before_rename_and_before_cleanup | PASS | passed |
| dst_prod_test6_ec2_split_generation_and_versioned_tagging_across_reboot | PASS | passed |
| dst_prod_test7_degraded_bulk_delete_duplicate_keys_and_cache_coherence | PASS | passed |

## Case Details — production-ecstore

| Case | Status | Detail |
| --- | --- | --- |
| dst_prod_test1_quorum_put_get_delete_offline_and_enospc | PASS | passed |
| dst_prod_test2_physical_bitrot_highwayhash_detect_reconstruct_and_heal | PASS | passed |
| dst_prod_test3_alice_power_loss_crash_consistency_old_or_new_never_mixed | PASS | passed |
| dst_prod_test4_deterministic_multiseed_concurrent_chaos_and_replay_equivalence | PASS | passed |
| dst_prod_test5_multipart_commit_crash_cutpoints_before_rename_and_before_cleanup | PASS | passed |
| dst_prod_test6_ec2_split_generation_and_versioned_tagging_across_reboot | PASS | passed |
| dst_prod_test7_degraded_bulk_delete_duplicate_keys_and_cache_coherence | PASS | passed |

## Case Details — production-ecstore

| Case | Status | Detail |
| --- | --- | --- |
| dst_prod_test1_quorum_put_get_delete_offline_and_enospc | PASS | passed |
| dst_prod_test2_physical_bitrot_highwayhash_detect_reconstruct_and_heal | PASS | passed |
| dst_prod_test3_alice_power_loss_crash_consistency_old_or_new_never_mixed | PASS | passed |
| dst_prod_test4_deterministic_multiseed_concurrent_chaos_and_replay_equivalence | PASS | passed |
| dst_prod_test5_multipart_commit_crash_cutpoints_before_rename_and_before_cleanup | PASS | passed |
| dst_prod_test6_ec2_split_generation_and_versioned_tagging_across_reboot | PASS | passed |
| dst_prod_test7_degraded_bulk_delete_duplicate_keys_and_cache_coherence | PASS | passed |

## Case Details — production-ecstore

| Case | Status | Detail |
| --- | --- | --- |
| dst_prod_test1_quorum_put_get_delete_offline_and_enospc | PASS | passed |
| dst_prod_test2_physical_bitrot_highwayhash_detect_reconstruct_and_heal | PASS | passed |
| dst_prod_test3_alice_power_loss_crash_consistency_old_or_new_never_mixed | PASS | passed |
| dst_prod_test4_deterministic_multiseed_concurrent_chaos_and_replay_equivalence | PASS | passed |
| dst_prod_test5_multipart_commit_crash_cutpoints_before_rename_and_before_cleanup | PASS | passed |
| dst_prod_test6_ec2_split_generation_and_versioned_tagging_across_reboot | PASS | passed |
| dst_prod_test7_degraded_bulk_delete_duplicate_keys_and_cache_coherence | PASS | passed |
