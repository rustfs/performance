<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# RustFS 1.0.1 single-node four-disk benchmark

- **Date**: 2026-10-06
- **Environment**: single node, 4 disks, 16 vCPU, 31 GiB RAM, EC 2+2, warp v1.8.2, concurrency 64, 5m rounds. Both products ran on the same machine and disks.
- **Concurrency**: 64
- **Duration**: 5m

- **Note**: Measurements are the original 30 strict rounds from the 2026-10-06 comparison. Three large-object GET rounds reported warp EOF errors; those rounds are included as recorded.

：RustFS 1.0.1 30 轮原始数据（单机四盘，原始严格轮）

## GET Results

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|---|---|---|---|---|---|---|---|---|---|
| 1KiB | 95.25 MiB/s | 97531.86 | 0.5ms | 0.5ms | 0.8ms | 1.5ms | 1ms | 1ms | 4.457s |
| 4KiB | 366.31 MiB/s | 93774.73 | 0.6ms | 0.5ms | 0.9ms | 1.5ms | 1ms | 1ms | 108ms |
| 16KiB | 1401.00 MiB/s | 89663.82 | 0.6ms | 0.6ms | 0.9ms | 1.6ms | 1ms | 2ms | 92ms |
| 128KiB | 2838.25 MiB/s | 22706.00 | 2.8ms | 2.5ms | 4.4ms | 5.4ms | 1ms | 3ms | 3.699s |
| 1MiB | 2927.04 MiB/s | 2927.04 | 21.9ms | 20.0ms | 34.6ms | 52.4ms | 4ms | 7ms | 1.569s |
| 4MiB | 229.60 MiB/s | 57.40 | 1242.6ms | 776.0ms | 3064.6ms | 5358.5ms | 1.24s | 5.355s | 11.163s |
| 8MiB | 336.71 MiB/s | 42.09 | 1553.4ms | 1180.1ms | 3633.5ms | 6521.9ms | 1.548s | 6.517s | 11.596s |
| 16MiB | 501.92 MiB/s | 31.37 | 2043.2ms | 1528.1ms | 4728.8ms | 9725.8ms | 2.033s | 9.715s | 25.726s |
| 32MiB | 546.52 MiB/s | 17.08 | 3916.5ms | 3345.2ms | 7557.0ms | 12359.5ms | 2.271s | 9.132s | 33.597s |
| 64MiB | 557.62 MiB/s | 8.71 | 7532.7ms | 6975.7ms | 12375.5ms | 19302.5ms | 2.306s | 11.029s | 29.607s |

## PUT Results

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|---|---|---|---|---|---|---|---|---|---|
| 1KiB | 0.81 MiB/s | 826.29 | 81.0ms | 35.5ms | 148.5ms | 792.0ms | 81ms | 792ms | 2.017s |
| 4KiB | 3.35 MiB/s | 856.75 | 97.9ms | 59.5ms | 143.7ms | 848.6ms | 98ms | 849ms | 2.873s |
| 16KiB | 15.88 MiB/s | 1016.04 | 76.1ms | 39.2ms | 127.4ms | 810.1ms | 76ms | 810ms | 2.934s |
| 128KiB | 64.28 MiB/s | 514.27 | 140.3ms | 44.1ms | 446.1ms | 987.7ms | 140ms | 988ms | 2.672s |
| 1MiB | 199.52 MiB/s | 199.52 | 334.6ms | 142.2ms | 805.2ms | 1381.8ms | 334ms | 1.381s | 5.265s |
| 4MiB | 408.52 MiB/s | 102.13 | 651.4ms | 586.7ms | 1243.3ms | 1776.1ms | 647ms | 1.771s | 4.374s |
| 8MiB | 544.08 MiB/s | 68.01 | 991.9ms | 928.5ms | 1628.5ms | 2188.8ms | 982ms | 2.176s | 3.207s |
| 16MiB | 652.72 MiB/s | 40.79 | 1606.3ms | 1486.5ms | 2596.0ms | 3109.5ms | 1.583s | 3.069s | 4.637s |
| 32MiB | 517.55 MiB/s | 16.17 | 4056.0ms | 4034.0ms | 5661.4ms | 6237.6ms | 3.537s | 5.679s | 9.274s |
| 64MiB | 597.32 MiB/s | 9.33 | 6873.9ms | 6868.4ms | 8473.3ms | 9223.6ms | 4.944s | 7.185s | 10.583s |

## MIXED Results

| 对象尺寸 | 总平均吞吐 | 总平均 obj/s | 读 Avg | 写 Avg |
|---|---|---|---|---|
| 1KiB | 1.91 MiB/s | 3256.61 | 11.0ms | 59.9ms |
| 4KiB | 6.66 MiB/s | 2841.06 | 29.2ms | 92.8ms |
| 16KiB | 19.20 MiB/s | 2047.81 | 25.7ms | 89.3ms |
| 128KiB | 63.99 MiB/s | 853.19 | 36.1ms | 303.7ms |
| 1MiB | 103.01 MiB/s | 171.62 | 131.1ms | 1835.1ms |
| 4MiB | 201.26 MiB/s | 83.81 | 587.8ms | 2501.9ms |
| 8MiB | 265.21 MiB/s | 55.21 | 1301.2ms | 2495.3ms |
| 16MiB | 349.65 MiB/s | 36.35 | 1586.8ms | 6085.3ms |
| 32MiB | 315.90 MiB/s | 16.42 | 2658.6ms | 17553.6ms |
| 64MiB | 365.67 MiB/s | 9.39 | 5331.7ms | 27396.1ms |
