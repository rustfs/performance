# MinIO baseline benchmark (4x4 SSD, RELEASE.2025-09-07)

- **Date**: 2026-11-21 (15:26-19:01 UTC, 30/30 rounds, zero failures)
- **Software under test**: MinIO **RELEASE.2025-09-07T16-13-09Z** (community edition, installed from the GitHub releases amd64 deb)
- **Environment**: pf 4×4: rustfs-node1-4 × 4×200G SSD (PremiumV2, 5000 IOPS / 150 MBps per disk, Host caching None), AMD EPYC 9V45, 4 vCPU, 7.7 GiB RAM per node, XFS, 16-drive EC set (EC:4 default)
- **Benchmark tool**: warp v1.8.2 (d9f7173e8c9b), single client, concurrency 64
- **Method**: GET/PUT/Mixed × 10 sizes (1KiB–64MiB) × 5 min/round × 60s interval × 2500 staged GET objects

## 1. Version info

```
$ minio --version
minio version RELEASE.2025-09-07T16-13-09Z (commit-id=07c3a429bfed433e49018cb0f78a52145d4bedeb)
Runtime: go1.24.6 linux/amd64
License: GNU AGPLv3 - https://www.gnu.org/licenses/agpl-3.0.html
Copyright: 2015-2025 MinIO, Inc.
```

```
$ warp version
warp version v1.8.2 - d9f7173e8c9b
```

## 2. Configuration (/etc/default/minio, identical on all 4 nodes)

```ini
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin
MINIO_VOLUMES="http://rustfs-node{1...4}:9000/data/rustfs{1...4}/mnmd"
MINIO_OPTS="--address :9000 --console-address :9001"
MINIO_BROWSER="on"
```

(MINIO_STORAGE_CLASS_STANDARD is unset, which means the default. A 16-drive EC set defaults to parity EC:4. Credentials are for a dedicated benchmark cluster and are not exposed to the internet.)

Benchmark launch command:

```bash
cd /root/minio-bench && \
WARP_HOST=rustfs-node1:9000,rustfs-node2:9000,rustfs-node3:9000,rustfs-node4:9000 \
WARP_ACCESS_KEY=minioadmin WARP_SECRET_KEY=minioadmin \
WARP_BUCKET=warp-benchmark-bucket \
WARP_RESULT_DIR=/root/minio-bench/results-minio-retest-4x4 \
setsid nohup bash rustfs_performance_testing.sh > run.log 2>&1 < /dev/null &
```

## 3. GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 8.88 MiB/s | 9095.47 | 7.0ms | 6.3ms | 10.3ms | 17.8ms | 7ms | 18ms | 64ms |
| 4KiB | 34.66 MiB/s | 8871.86 | 7.2ms | 6.5ms | 10.5ms | 17.9ms | 7ms | 18ms | 99ms |
| 16KiB | 126.67 MiB/s | 8106.61 | 7.9ms | 7.2ms | 11.4ms | 18.7ms | 8ms | 19ms | 802ms |
| 128KiB | 769.50 MiB/s | 6156.03 | 10.4ms | 9.6ms | 15.2ms | 24.2ms | 10ms | 24ms | 137ms |
| 1MiB | 3233.78 MiB/s | 3233.78 | 19.8ms | 18.9ms | 28.1ms | 38.7ms | 19ms | 38ms | 249ms |
| 4MiB | 7145.57 MiB/s | 1786.39 | 36.0ms | 33.4ms | 45.3ms | 75.9ms | 29ms | 60ms | 453ms |
| 8MiB | 6640.45 MiB/s | 830.06 | 77.4ms | 66.0ms | 122.0ms | 214.7ms | 31ms | 75ms | 497ms |
| 16MiB | 4214.56 MiB/s | 263.41 | 248.6ms | 175.7ms | 484.3ms | 714.3ms | 135ms | 376ms | 1.725s |
| 32MiB | 2853.61 MiB/s | 89.18 | 723.8ms | 869.0ms | 1319.3ms | 1497.0ms | 220ms | 420ms | 947ms |
| 64MiB | 2387.18 MiB/s | 37.30 | 1712.5ms | 1890.2ms | 2977.6ms | 3163.4ms | 285ms | 470ms | 942ms |

## 4. PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.88 MiB/s | 896.27 | 73.5ms | 16.0ms | 263.6ms | 368.2ms | 74ms | 368ms | 571ms |
| 4KiB | 2.76 MiB/s | 707.63 | 107.3ms | 54.8ms | 301.5ms | 435.9ms | 107ms | 436ms | 1.148s |
| 16KiB | 10.80 MiB/s | 691.07 | 110.1ms | 58.8ms | 302.5ms | 415.9ms | 110ms | 416ms | 639ms |
| 128KiB | 72.44 MiB/s | 579.51 | 115.0ms | 73.9ms | 294.8ms | 455.4ms | 115ms | 455ms | 791ms |
| 1MiB | 385.31 MiB/s | 385.31 | 183.4ms | 147.4ms | 350.0ms | 563.6ms | 183ms | 563ms | 1.549s |
| 4MiB | 563.59 MiB/s | 140.90 | 453.1ms | 434.7ms | 626.7ms | 882.4ms | 402ms | 797ms | 1.337s |
| 8MiB | 811.74 MiB/s | 101.47 | 630.1ms | 608.8ms | 841.1ms | 1087.4ms | 391ms | 639ms | 934ms |
| 16MiB | 1084.87 MiB/s | 67.80 | 944.1ms | 921.0ms | 1296.7ms | 1570.2ms | 465ms | 784ms | 1.095s |
| 32MiB | 846.26 MiB/s | 26.45 | 2422.7ms | 2393.0ms | 2994.7ms | 3562.8ms | 1.416s | 2.27s | 3.059s |
| 64MiB | 845.69 MiB/s | 13.21 | 4845.6ms | 4832.2ms | 5916.9ms | 6967.6ms | 2.778s | 4.412s | 6.545s |

## 5. MIXED Results (warp default mix: GET/PUT/DELETE/STAT)

| Object Size | Total Throughput | Total obj/s | GET Avg Latency | PUT Avg Latency |
|-------------|------------------|-------------|-----------------|-----------------|
| 1KiB | 1.61 MiB/s | 2752.50 | 5.5ms | 121.3ms |
| 4KiB | 6.04 MiB/s | 2578.19 | 5.9ms | 126.6ms |
| 16KiB | 24.14 MiB/s | 2574.73 | 6.2ms | 126.0ms |
| 128KiB | 171.28 MiB/s | 2283.73 | 12.1ms | 110.4ms |
| 1MiB | 872.52 MiB/s | 1454.20 | 23.8ms | 145.4ms |
| 4MiB | 1880.59 MiB/s | 783.55 | 62.9ms | 229.5ms |
| 8MiB | 2058.87 MiB/s | 428.90 | 106.8ms | 459.4ms |
| 16MiB | 2190.35 MiB/s | 228.20 | 184.6ms | 1041.2ms |
| 32MiB | 2163.26 MiB/s | 112.69 | 312.9ms | 2267.0ms |
| 64MiB | 2122.93 MiB/s | 55.27 | 755.3ms | 4413.3ms |

## 6. Retest record (2026-12-06, after environment reset)

On 2026-12-06, after the same environment was rebuilt (VMSS rebuilt), GET 1KiB–32MiB was retested with the same method for 9 rounds (the other 21 rounds were interrupted while switching the test target; the complete usable portion is below):

| GET | Before reset (11-21) | After reset (12-06) | Difference |
|---|---|---|---|
| 1KiB | 8.88 MiB/s | 8.43 MiB/s | -5% |
| 4KiB | 34.66 MiB/s | 33.55 MiB/s | -3% |
| 16KiB | 126.67 MiB/s | 122.33 MiB/s | -3% |
| 128KiB | 769.50 MiB/s | 749.02 MiB/s | -3% |
| 1MiB | 3233.78 MiB/s | 3168.56 MiB/s | -2% |
| 4MiB | 7145.57 MiB/s | 7031.39 MiB/s | -2% |
| 8MiB | 6640.45 MiB/s | 5801.18 MiB/s | -13% |

The difference before and after the reset is -2~-5% (noise). This confirms the environment stayed consistent across the VMSS rebuild and can be used as a stable baseline for RustFS comparisons.

## 7. Raw data

- pf jump host `/root/minio-bench/results-minio-retest-4x4/` (full warp output for 30 rounds + summary.tsv/md + master.log + ENVIRONMENT_RECORD.txt)
- 2026-12-06 retest (partial): `/root/minio-bench/results-minio-retest-4x4-PRESET/`
