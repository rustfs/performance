<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# RustFS 1.0.7 — 4-node, 16-drive

- **Note**: Published from the 2026-11-26 4-node run. The source filename said HDD; the run notes describe 4×200 GB Azure disks per node, 16 drives, EC parity 4, 4 vCPU and 7.7 GiB RAM per node.

- **Environment**: 4 nodes × 4 × 200 GB Azure disks, 16 drives, EC parity 4, 4 vCPU and 7.7 GiB RAM per node, warp v1.8.2, concurrency 64, 5m.
- **日期**: 2026-11-26（13:40–20:31 UTC，30/30 轮零失败）
- **被测软件**: **rustfs 1.0.7 正式版**（release tag [1.0.7](https://github.com/rustfs/rustfs/releases/tag/1.0.7)，`rustfs-linux-x86_64-gnu-v1.0.7.deb`，build 2026-11-26 03:54:32 UTC）
- **方法**: GET/PUT/Mixed × **10 sizes（1KiB · 4KiB · 16KiB · 128KiB · 1MiB · 4MiB · 8MiB · 16MiB · 32MiB · 64MiB）** × **64 并发** × 5 min/轮 × 60 s 间隔 × 2500 staged GET objects，顺序 GET→PUT→MIXED

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 8.06 MiB/s | 8257.64 | 7.8ms | 7.5ms | 10.2ms | 14.4ms | 8ms | 14ms | 365ms |
| 4KiB | 32.24 MiB/s | 8254.37 | 7.8ms | 7.5ms | 10.1ms | 14.6ms | 8ms | 15ms | 65ms |
| 16KiB | 125.65 MiB/s | 8041.85 | 8.0ms | 7.7ms | 10.3ms | 14.6ms | 8ms | 15ms | 212ms |
| 128KiB | 850.70 MiB/s | 6805.62 | 9.4ms | 9.1ms | 12.3ms | 17.5ms | 9ms | 17ms | 125ms |
| 1MiB | 2140.22 MiB/s | 2140.22 | 29.9ms | 29.0ms | 38.3ms | 53.4ms | 28ms | 52ms | 311ms |
| 4MiB | 3793.90 MiB/s | 948.47 | 67.6ms | 65.2ms | 88.5ms | 118.3ms | 57ms | 101ms | 322ms |
| 8MiB | 4039.87 MiB/s | 504.98 | 126.9ms | 123.1ms | 165.3ms | 222.9ms | 97ms | 173ms | 1.056s |
| 16MiB | 4211.94 MiB/s | 263.25 | 245.1ms | 224.8ms | 324.8ms | 687.4ms | 169ms | 583ms | 3.574s |
| 32MiB | 3222.85 MiB/s | 100.71 | 648.1ms | 627.8ms | 828.9ms | 1215.3ms | 511ms | 1.027s | 4.949s |
| 64MiB | 2675.92 MiB/s | 41.81 | 1539.4ms | 1491.2ms | 1976.3ms | 2570.9ms | 1.278s | 1.917s | 3.937s |

**GET 观察**：峰值 16MiB 档 4.21 GiB/s；小对象 1KiB–16KiB obj/s 稳定在 8000+；1KiB TTFB Worst 365ms 为长尾毛刺（P99 14.4ms 正常）。

## PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.67 MiB/s | 689.62 | 93.4ms | 88.4ms | 121.3ms | 201.0ms | 93ms | 201ms | 340ms |
| 4KiB | 2.62 MiB/s | 671.58 | 95.5ms | 88.6ms | 127.2ms | 219.2ms | 96ms | 219ms | 518ms |
| 16KiB | 10.16 MiB/s | 650.42 | 98.3ms | 89.9ms | 135.9ms | 218.0ms | 98ms | 218ms | 439ms |
| 128KiB | 71.81 MiB/s | 574.46 | 111.8ms | 104.2ms | 148.0ms | 254.3ms | 112ms | 254ms | 1.167s |
| 1MiB | 354.71 MiB/s | 354.71 | 180.1ms | 173.4ms | 228.2ms | 311.9ms | 179ms | 311ms | 471ms |
| 4MiB | 927.39 MiB/s | 231.85 | 275.8ms | 268.9ms | 338.3ms | 432.7ms | 272ms | 428ms | 953ms |
| 8MiB | 1240.92 MiB/s | 155.12 | 412.6ms | 399.9ms | 516.7ms | 673.0ms | 382ms | 626ms | 2.187s |
| 16MiB | 1596.99 MiB/s | 99.81 | 637.7ms | 625.9ms | 787.9ms | 962.6ms | 565ms | 862ms | 1.442s |
| 32MiB | 1064.72 MiB/s | 33.27 | 1923.1ms | 1917.1ms | 2178.6ms | 2463.7ms | 1.56s | 2.035s | 2.509s |
| 64MiB | 1025.36 MiB/s | 16.02 | 3993.2ms | 4006.0ms | 4546.2ms | 5100.5ms | 3.002s | 4.204s | 5.589s |

**PUT 观察**：大对象峰值 16MiB 档 1.60 GiB/s；64MiB 档回落至 1.03 GiB/s（P50 4.0s）；小对象 obj/s 650–690，P99 延迟 201–254ms。

## MIXED Results（warp 默认混合：GET/PUT/DELETE/STAT）

| Object Size | Total Throughput | Total obj/s | GET Avg | GET P50 | GET P90 | GET P99 | PUT Avg | PUT P50 | PUT P90 | PUT P99 |
|-------------|------------------|-------------|---------|---------|---------|---------|---------|---------|---------|---------|
| 1KiB | 0.53 MiB/s | 908.42 | 39.3ms | 34.8ms | 72.8ms | 93.6ms | 126.7ms | 120.8ms | 176.8ms | 242.0ms |
| 4KiB | 2.04 MiB/s | 871.99 | 43.3ms | 40.1ms | 76.8ms | 97.1ms | 126.5ms | 124.1ms | 175.3ms | 239.9ms |
| 16KiB | 8.11 MiB/s | 865.19 | 45.0ms | 44.0ms | 76.9ms | 96.1ms | 129.0ms | 127.5ms | 174.8ms | 235.0ms |
| 128KiB | 63.67 MiB/s | 848.95 | 44.0ms | 43.4ms | 73.7ms | 94.9ms | 134.3ms | 131.9ms | 179.9ms | 247.6ms |
| 1MiB | 423.70 MiB/s | 706.13 | 51.7ms | 49.6ms | 73.6ms | 101.9ms | 188.4ms | 179.5ms | 251.2ms | 325.5ms |
| 4MiB | 1241.87 MiB/s | 517.45 | 76.8ms | 74.0ms | 104.8ms | 150.5ms | 266.9ms | 260.1ms | 337.2ms | 428.2ms |
| 8MiB | 1752.27 MiB/s | 365.08 | 117.0ms | 110.6ms | 155.9ms | 321.9ms | 392.8ms | 376.2ms | 484.7ms | 749.1ms |
| 16MiB | 2349.42 MiB/s | 244.74 | 186.4ms | 177.1ms | 258.2ms | 393.2ms | 597.3ms | 579.2ms | 764.9ms | 1016.8ms |
| 32MiB | 2079.84 MiB/s | 108.28 | 315.8ms | 293.4ms | 417.1ms | 789.0ms | 2231.0ms | 2164.0ms | 2738.2ms | 3074.3ms |
| 64MiB | 2224.68 MiB/s | 58.00 | 624.2ms | 606.0ms | 905.0ms | 1228.8ms | 3974.2ms | 3932.9ms | 4824.6ms | 5546.3ms |

**MIXED 观察**：Total 吞吐 16MiB 档峰值 2.35 GiB/s；GET 半区全尺寸保持低延迟（P99 94ms–1.23s）；PUT 半区 32MiB/64MiB 延迟显著放大（PUT P99 3.07s / 5.55s）。warp 混合默认还含 DELETE/STAT 操作（各轮 Report 中另有其分位，未列入主表）。

## 结果概要

- GET 峰值：16MiB 档 **4.21 GiB/s**；小对象 1KiB 21,890→8258 obj/s 区间稳定
- PUT 峰值：16MiB 档 **1.60 GiB/s**；64MiB 档 1.03 GiB/s
- MIXED 峰值：16MiB 档 **2.35 GiB/s**
- 30 轮全部 `warp=0 capture=0` 认证通过，零错误零失败

## 原始数据
