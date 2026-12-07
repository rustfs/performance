<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# RustFS 1.0.0 performance testing report

- **Date**: 2026-09-27
- **Package**: rustfs 1.0.0 (deb, build 2026-09-16, commit d47f54bfb)
- **Trigger**: manual
- **Run window**: 2026-09-27 15:36–20:35 UTC

# RustFS Performance Test Results

- Date: 2026-09-27 20:35:18 UTC
- Target: 4-node cluster
- Concurrency: 64; duration: 5m; sleep: 60s; GET objects: 2500
- Methods: get put mixed; sizes: 1KiB 4KiB 16KiB 128KiB 1MiB 4MiB 8MiB 16MiB 32MiB 64MiB
- Rounds: selected=30; parsed=30; failed=0

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 14.10 MiB/s | 14436.20 | 4.4ms | 4.2ms | 5.5ms | 7.3ms | 4ms | 7ms | 618ms |
| 4KiB | 55.82 MiB/s | 14289.90 | 4.4ms | 4.3ms | 5.6ms | 7.3ms | 4ms | 7ms | 662ms |
| 16KiB | 221.58 MiB/s | 14181.00 | 4.5ms | 4.3ms | 5.7ms | 7.7ms | 4ms | 8ms | 166ms |
| 128KiB | 1645.17 MiB/s | 13161.36 | 4.8ms | 4.7ms | 6.1ms | 8.2ms | 5ms | 8ms | 773ms |
| 1MiB | 4849.68 MiB/s | 4849.68 | 13.2ms | 12.9ms | 16.2ms | 20.1ms | 12ms | 19ms | 91ms |
| 4MiB | 5879.61 MiB/s | 1469.90 | 43.5ms | 40.5ms | 59.3ms | 102.2ms | 23ms | 35ms | 254ms |
| 8MiB | 5834.85 MiB/s | 729.36 | 87.7ms | 81.6ms | 120.2ms | 179.6ms | 34ms | 51ms | 454ms |
| 16MiB | 5824.98 MiB/s | 364.06 | 175.5ms | 151.9ms | 274.2ms | 493.8ms | 46ms | 97ms | 7.358s |
| 32MiB | 4946.70 MiB/s | 154.58 | 453.3ms | 136.1ms | 1002.5ms | 5639.7ms | 259ms | 4.563s | 11.189s |
| 64MiB | 3174.99 MiB/s | 49.61 | 1348.9ms | 514.2ms | 4270.3ms | 9541.6ms | 397ms | 4.7s | 9.602s |

## PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.78 MiB/s | 797.35 | 82.8ms | 67.6ms | 87.4ms | 588.8ms | 83ms | 589ms | 3.413s |
| 4KiB | 3.36 MiB/s | 859.43 | 83.9ms | 70.5ms | 120.9ms | 368.5ms | 84ms | 368ms | 3.506s |
| 16KiB | 12.83 MiB/s | 820.86 | 157.3ms | 139.6ms | 208.8ms | 781.0ms | 157ms | 781ms | 5.597s |
| 128KiB | 91.18 MiB/s | 729.43 | 141.2ms | 107.1ms | 216.3ms | 1012.6ms | 141ms | 1.013s | 7.866s |
| 1MiB | 154.81 MiB/s | 154.81 | 442.9ms | 146.8ms | 1059.4ms | 4114.5ms | 442ms | 4.114s | 11.576s |
| 4MiB | 402.67 MiB/s | 100.67 | 752.2ms | 292.2ms | 1557.6ms | 8328.3ms | 747ms | 8.282s | 23.857s |
| 8MiB | 525.71 MiB/s | 65.71 | 1082.6ms | 565.4ms | 2137.9ms | 10055.8ms | 1.072s | 10.045s | 37.09s |
| 16MiB | 666.72 MiB/s | 41.69 | 1704.3ms | 808.0ms | 4528.1ms | 11888.3ms | 1.62s | 10.744s | 27.037s |
| 32MiB | 329.83 MiB/s | 10.31 | 6272.3ms | 6413.4ms | 7824.0ms | 8660.6ms | 5.189s | 7.656s | 12.707s |
| 64MiB | 344.95 MiB/s | 5.39 | 11989.4ms | 11969.7ms | 14608.2ms | 16262.1ms | 8.751s | 13.07s | 19.391s |

## MIXED Results (Total)

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
|-------------|----------------------|-----------------|---------------|---------------|
| 1KiB | 1.36 MiB/s | 2316.31 | 9.7ms | 83.9ms |
| 4KiB | 5.27 MiB/s | 2249.99 | 12.9ms | 105.9ms |
| 16KiB | 21.06 MiB/s | 2246.59 | 10.3ms | 92.6ms |
| 128KiB | 169.70 MiB/s | 2262.61 | 10.5ms | 93.1ms |
| 1MiB | 244.00 MiB/s | 406.69 | 102.8ms | 504.6ms |
| 4MiB | 435.33 MiB/s | 181.43 | 314.1ms | 875.5ms |
| 8MiB | 497.56 MiB/s | 103.57 | 1059.0ms | 1458.7ms |
| 16MiB | 626.58 MiB/s | 65.18 | 947.6ms | 2289.3ms |
| 32MiB | 423.78 MiB/s | 21.97 | 1082.5ms | 16272.5ms |
| 64MiB | 421.97 MiB/s | 10.85 | 2596.3ms | 30603.4ms |
