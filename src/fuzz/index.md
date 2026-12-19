---
title: "RustFS Continuous Fuzzing Harness Inventory"
canonical: "https://trust.rustfs.com/#fuzz"
source_repo: "https://github.com/rustfs/rustfs/tree/main/fuzz"
targets_count: 33
license: "Apache-2.0"
---

# RustFS Memory Safety & Input Fuzzing Harness

RustFS maintains **33 cargo-fuzz targets** covering S3 protocol parsing, SigV4/IAM authentication, erasure-coded storage framing, FileMeta deserialization, lifecycle/delete quorum logic, path containment security, and heal admission control.

## Run Locally

```bash
cargo install cargo-fuzz && rustup toolchain install nightly
cd fuzz && cargo +nightly fuzz list
cargo +nightly fuzz run fuzz_s3_sigv4_and_xml -- -max_total_time=300
```

## Fuzz Target Inventory

| Target | Domain | Coverage |
| --- | --- | --- |
| `fuzz_http1_etag` | protocol | HTTP/1.1 ETag parsing and quoting edge cases. |
| `fuzz_list_objects_v1_marker` | protocol | ListObjectsV1 marker pagination and delimiter boundary decoding. |
| `fuzz_s3_select_sql` | protocol | S3 Select SQL expression parser and evaluation safety. |
| `fuzz_s3_sigv4_and_xml` | protocol | Combined SigV4 signature verification and S3 XML payload parsing. |
| `notify_xml` | protocol | Bucket notification XML configuration parser. |
| `s3_http_operation_attribution` | protocol | HTTP request routing to canonical S3 operation names. |
| `fuzz_iam_policy_eval` | auth | IAM policy JSON grammar, wildcards, and condition evaluation. |
| `fuzz_kms_envelope` | auth | KMS key envelope serialization, decryption bounds, and header parsing. |
| `policy_ingress` | auth | Bucket policy ingress parsing and malformed document rejection. |
| `sigv4_request` | auth | AWS Signature Version 4 canonical request and credential scope parsing. |
| `fuzz_bitrot_framing` | storage | HighwayHash/bitrot block framing and corruption detection. |
| `fuzz_compression_stream` | storage | Streaming compression and decompression frame handling. |
| `fuzz_erasure_range_decode` | storage | Reed-Solomon erasure-coded partial byte-range decoding. |
| `fuzz_multipart_checksum` | storage | Multipart upload part checksum aggregation and validation. |
| `fuzz_multipart_read_ranges` | storage | Multipart object ranged reads across part boundaries. |
| `bucket_resync_status` | metadata | Bucket metadata resync state decoding. |
| `fuzz_filemeta_decode` | metadata | Binary xl.meta / FileMeta deserialization from untrusted bytes. |
| `fuzz_filemeta_version_history` | metadata | Multi-version FileMeta history ordering and delete-marker consistency. |
| `local_metadata` | metadata | Local disk metadata record decoding and boundary checks. |
| `peer_ip_snapshot` | metadata | Cluster peer IP snapshot parsing and topology membership updates. |
| `fuzz_delete_legacy_ambiguous` | lifecycle | Legacy unversioned vs versioned ambiguous object delete resolution. |
| `fuzz_delete_log_record` | lifecycle | Durable delete-log record encoding, decoding, and replay safety. |
| `fuzz_delete_metadata_quorum` | lifecycle | Delete metadata quorum resolution across inconsistent shard votes. |
| `fuzz_lifecycle_version_selection` | lifecycle | Lifecycle expiration and transition rule matching across version stacks. |
| `replication_expired_retention` | lifecycle | Replication handling for expired objects and Object Lock retention states. |
| `archive_extract` | security | Archive entry path normalization and zip-slip containment checks. |
| `bucket_validation` | security | Public S3 bucket-name and object-key syntax validation rules. |
| `bucket_validation_storage_api` | security | Storage-layer API bucket and object argument validation invariants. |
| `fuzz_extract_quota` | security | Bucket quota configuration extraction and byte-limit boundary parsing. |
| `path_containment` | security | Object path normalization and traversal containment invariants. |
| `path_containment_storage_api` | security | Storage-API filesystem path containment against traversal and symlink escape. |
| `admission_permit` | healing | Admission accounting when HTTP requests and disk jobs release permits out of order. |
| `heal_admission` | healing | Best-effort heal queue saturation, abandoned receipts, FIFO dequeue, and guarded retries. |
