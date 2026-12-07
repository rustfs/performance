<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# MinIO 4×4 performance testing report (4-core / 8GB nodes)

- **Topology**: 4 nodes × 4 × 200 GB NVMe, 4 vCPU and 7.7 GiB RAM per node, 16-drive erasure set, warp v1.8.2, concurrency 64, 5m. Credentials and license paths omitted.
- **Date**: 2026-11-03
- **Package**: MinIO AIStor `RELEASE.2026-09-19T17-05-25Z` (commit `cea38c7e83d1ebafea7b9b5d1be53878deaa9772`), deb `aistor_20260919170525.0.0_amd64.deb`
- **Benchmark tool**: warp v1.8.2 (d9f7173)
- **Trigger**: manual
- **Run window**: 2026-11-03 03:11–06:50 UTC; 30/30 rounds parsed, failed=0
# MinIO benchmark results

- Date: 2026-11-03 06:50:03 UTC
- Target: 4-node cluster
- Concurrency: 64; duration: 5m; sleep: 60s; GET objects: 2500
- Methods: get put mixed; sizes: 1KiB 4KiB 16KiB 128KiB 1MiB 4MiB 8MiB 16MiB 32MiB 64MiB
- Rounds: selected=30; parsed=30; failed=0

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 6.61 MiB/s | 6764.33 | 9.5ms | 8.5ms | 14.2ms | 22.6ms | 9ms | 23ms | 919ms |
| 4KiB | 26.64 MiB/s | 6819.61 | 9.5ms | 8.5ms | 14.2ms | 22.8ms | 9ms | 23ms | 841ms |
| 16KiB | 98.51 MiB/s | 6304.45 | 10.2ms | 9.2ms | 15.1ms | 24.1ms | 10ms | 24ms | 904ms |
| 128KiB | 639.13 MiB/s | 5113.04 | 12.5ms | 11.4ms | 18.5ms | 29.0ms | 12ms | 29ms | 700ms |
| 1MiB | 3031.42 MiB/s | 3031.42 | 21.1ms | 19.8ms | 30.8ms | 43.8ms | 20ms | 43ms | 236ms |
| 4MiB | 2307.65 MiB/s | 576.91 | 111.1ms | 118.4ms | 132.5ms | 149.7ms | 108ms | 146ms | 381ms |
| 8MiB | 2298.86 MiB/s | 287.36 | 221.2ms | 235.3ms | 259.2ms | 277.5ms | 112ms | 156ms | 352ms |
| 16MiB | 3006.16 MiB/s | 187.89 | 338.5ms | 338.3ms | 392.2ms | 473.8ms | 162ms | 211ms | 418ms |
| 32MiB | 2797.87 MiB/s | 87.43 | 726.0ms | 695.7ms | 944.0ms | 1074.7ms | 157ms | 305ms | 443ms |
| 64MiB | 2465.47 MiB/s | 38.52 | 1645.5ms | 1818.6ms | 2015.8ms | 2085.7ms | 239ms | 345ms | 557ms |

## PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 1.04 MiB/s | 1061.21 | 68.1ms | 54.0ms | 124.4ms | 219.0ms | 68ms | 219ms | 468ms |
| 4KiB | 4.39 MiB/s | 1122.88 | 58.3ms | 44.7ms | 107.2ms | 211.4ms | 58ms | 211ms | 510ms |
| 16KiB | 17.87 MiB/s | 1143.54 | 61.8ms | 49.6ms | 106.7ms | 213.9ms | 62ms | 214ms | 530ms |
| 128KiB | 99.18 MiB/s | 793.46 | 81.0ms | 59.3ms | 157.4ms | 290.1ms | 81ms | 290ms | 724ms |
| 1MiB | 420.94 MiB/s | 420.94 | 154.4ms | 128.9ms | 269.7ms | 415.6ms | 154ms | 415ms | 894ms |
| 4MiB | 527.10 MiB/s | 131.77 | 485.5ms | 483.4ms | 651.3ms | 810.6ms | 468ms | 787ms | 1.116s |
| 8MiB | 778.04 MiB/s | 97.26 | 659.6ms | 647.9ms | 898.1ms | 1104.1ms | 569ms | 940ms | 1.248s |
| 16MiB | 950.45 MiB/s | 59.40 | 1082.4ms | 1068.1ms | 1445.3ms | 1804.2ms | 811ms | 1.305s | 1.681s |
| 32MiB | 810.85 MiB/s | 25.34 | 2525.4ms | 2527.8ms | 3004.0ms | 3482.6ms | 1.799s | 2.5s | 2.955s |
| 64MiB | 852.17 MiB/s | 13.32 | 4814.7ms | 4796.6ms | 5701.4ms | 6535.5ms | 3.438s | 4.885s | 8.595s |

## MIXED Results (Total)

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
|-------------|----------------------|-----------------|---------------|---------------|
| 1KiB | 1.61 MiB/s | 2749.96 | 13.9ms | 49.4ms |
| 4KiB | 5.64 MiB/s | 2406.21 | 15.6ms | 56.9ms |
| 16KiB | 25.64 MiB/s | 2734.67 | 13.7ms | 50.4ms |
| 128KiB | 156.22 MiB/s | 2082.96 | 18.6ms | 65.7ms |
| 1MiB | 855.78 MiB/s | 1426.32 | 29.8ms | 89.8ms |
| 4MiB | 1886.35 MiB/s | 785.98 | 51.3ms | 272.8ms |
| 8MiB | 2035.52 MiB/s | 424.12 | 89.2ms | 582.1ms |
| 16MiB | 2246.13 MiB/s | 234.03 | 147.0ms | 1275.8ms |
| 32MiB | 2168.61 MiB/s | 112.96 | 253.8ms | 2804.0ms |
| 64MiB | 2128.28 MiB/s | 55.39 | 671.0ms | 5379.8ms |
