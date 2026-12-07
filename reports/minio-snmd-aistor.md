<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# MinIO AIStor single-node four-disk benchmark

- **Date**: 2026-10-06
- **Environment**: single node, 4 disks, 16 vCPU, 31 GiB RAM, EC 2+2, warp v1.8.2, concurrency 64, 5m rounds. Both products ran on the same machine and disks.
- **Concurrency**: 64
- **Duration**: 5m

- **Package**: MinIO AIStor 20260919170525.0.0
- **Note**: Same machine, disks, and workload as the RustFS 1.0.1 single-node run dated 2026-10-06. 30 rounds, zero recorded warp errors.

：MinIO AIStor 30 轮原始数据（单机四盘，零错误）

## GET Results

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|---|---|---|---|---|---|---|---|---|---|
| 1KiB | 47.16 MiB/s | 48288.27 | 1.2ms | 1.1ms | 2.1ms | 4.0ms | 1ms | 4ms | 54ms |
| 4KiB | 180.25 MiB/s | 46144.43 | 1.3ms | 1.1ms | 2.2ms | 4.3ms | 1ms | 4ms | 237ms |
| 16KiB | 687.64 MiB/s | 44008.77 | 1.4ms | 1.2ms | 2.3ms | 4.5ms | 1ms | 4ms | 112ms |
| 128KiB | 3087.16 MiB/s | 24697.26 | 2.5ms | 2.2ms | 4.4ms | 8.2ms | 2ms | 8ms | 51ms |
| 1MiB | 108.39 MiB/s | 108.39 | 609.2ms | 776.1ms | 1525.3ms | 2022.3ms | 608ms | 2.019s | 6.439s |
| 4MiB | 551.85 MiB/s | 137.96 | 518.1ms | 77.2ms | 1648.4ms | 4143.7ms | 315ms | 2.949s | 6.494s |
| 8MiB | 689.80 MiB/s | 86.23 | 841.1ms | 180.3ms | 2556.6ms | 6048.3ms | 297ms | 2.737s | 7.819s |
| 16MiB | 948.07 MiB/s | 59.25 | 1568.4ms | 697.8ms | 3936.5ms | 9764.2ms | 285ms | 2.895s | 8.483s |
| 32MiB | 793.72 MiB/s | 24.80 | 2719.6ms | 1796.0ms | 6990.4ms | 12776.9ms | 315ms | 3.052s | 8.01s |
| 64MiB | 1453.60 MiB/s | 22.71 | 3361.9ms | 2534.2ms | 7618.9ms | 13718.4ms | 198ms | 3.035s | 6.937s |

## PUT Results

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|---|---|---|---|---|---|---|---|---|---|
| 1KiB | 1.40 MiB/s | 1431.22 | 56.3ms | 7.6ms | 75.6ms | 779.5ms | 56ms | 779ms | 1.992s |
| 4KiB | 5.83 MiB/s | 1492.96 | 46.8ms | 9.2ms | 61.9ms | 773.5ms | 47ms | 773ms | 1.639s |
| 16KiB | 9.55 MiB/s | 611.42 | 109.9ms | 17.6ms | 433.3ms | 1084.9ms | 110ms | 1.085s | 2.478s |
| 128KiB | 82.05 MiB/s | 656.38 | 107.9ms | 20.7ms | 382.3ms | 977.9ms | 108ms | 978ms | 2.66s |
| 1MiB | 324.32 MiB/s | 324.32 | 211.5ms | 64.4ms | 726.3ms | 1481.6ms | 211ms | 1.481s | 5.304s |
| 4MiB | 728.80 MiB/s | 182.20 | 355.2ms | 165.4ms | 877.5ms | 1685.8ms | 351ms | 1.682s | 6.873s |
| 8MiB | 906.00 MiB/s | 113.25 | 588.9ms | 397.9ms | 1296.8ms | 2474.8ms | 388ms | 1.924s | 6.643s |
| 16MiB | 954.44 MiB/s | 59.65 | 1091.1ms | 944.1ms | 1908.8ms | 3195.7ms | 506ms | 1.669s | 6.273s |
| 32MiB | 959.67 MiB/s | 29.99 | 2145.7ms | 2060.3ms | 2989.8ms | 4176.9ms | 1.25s | 3.104s | 8.042s |
| 64MiB | 972.54 MiB/s | 15.20 | 4204.1ms | 4095.1ms | 5396.1ms | 6970.8ms | 2.387s | 5.028s | 8.637s |

## MIXED Results

| 对象尺寸 | 总平均吞吐 | 总平均 obj/s | 读 Avg | 写 Avg |
|---|---|---|---|---|
| 1KiB | 3.31 MiB/s | 5650.73 | 1.7ms | 73.6ms |
| 4KiB | 12.55 MiB/s | 5356.02 | 1.7ms | 70.6ms |
| 16KiB | 13.00 MiB/s | 1386.24 | 1.0ms | 334.4ms |
| 128KiB | 37.70 MiB/s | 502.63 | 1.0ms | 880.5ms |
| 1MiB | 81.11 MiB/s | 135.21 | 233.5ms | 2491.9ms |
| 4MiB | 248.57 MiB/s | 103.48 | 455.3ms | 2879.2ms |
| 8MiB | 340.30 MiB/s | 70.96 | 885.4ms | 3481.9ms |
| 16MiB | 572.79 MiB/s | 59.57 | 1180.0ms | 3950.6ms |
| 32MiB | 548.24 MiB/s | 28.42 | 2122.5ms | 8737.8ms |
| 64MiB | 612.24 MiB/s | 15.78 | 4323.2ms | 13779.2ms |
