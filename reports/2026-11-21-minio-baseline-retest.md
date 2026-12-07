<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# MinIO 基线复测（4×4 HDD 集群，RELEASE.2025-09-07）

- **Environment**: 4 nodes × 4 × 200 GB HDD, warp v1.8.2, concurrency 64, 5m. MinIO RELEASE.2025-09-07.
- **日期**: 2026-11-21（15:26–19:01 UTC）
- **目的**: 复核 2026-11-11 旧基线（reports/minio-latest.md 同方法论那次 4×4 HDD 轮）中 GET 4MiB/8MiB 异常高值是否可复现。**结论：复现（4MiB -0.8%），是 MinIO 在该区间的真实优势，非缓存假象**
- **被测软件**: MinIO **RELEASE.2025-09-07T16-13-09Z**（社区版，commit 07c3a429，amd64 deb，GitHub releases 安装）
- **硬件**: 每节点 4×200G XFS，Azure Standard_LRS（**Standard HDD** 级；设备名呈 NVMe 形态但后端为网络盘）
- **方法**: GET 全部尺寸 → PUT 全部尺寸 → MIXED 全部尺寸（warp mixed 默认 45% GET + 55% PUT）
- **参数**: 并发 64；单轮 5m；轮间间隔 60s；GET objects 2500；bucket `warp-benchmark-bucket`
- **前置状态**: 干净盘（rustfs 2026.11.21~nightly 全停+purge 后重新格式化）
- **轮次**: selected=30; parsed=30; failed=0（轮次认证 warp=0 capture=0）

## GET 结果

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

## PUT 结果

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.88 MiB/s | 896.27 | 73.5ms | 16.0ms | 263.6ms | 368.2ms | 74ms | 368ms | 571ms |
| 4KiB | 2.76 MiB/s | 707.63 | 107.3ms | 54.8ms | 301.5ms | 435.9ms | 107ms | 436ms | 1.148s |
| 16KiB | 10.80 MiB/s | 691.07 | 110.1ms | 58.8ms | 302.8ms | 415.9ms | 110ms | 416ms | 639ms |
| 128KiB | 72.44 MiB/s | 579.51 | 115.0ms | 73.9ms | 294.8ms | 455.4ms | 115ms | 455ms | 791ms |
| 1MiB | 385.31 MiB/s | 385.31 | 183.4ms | 147.4ms | 350.0ms | 563.6ms | 183ms | 563ms | 1.549s |
| 4MiB | 563.59 MiB/s | 140.90 | 453.1ms | 434.7ms | 626.7ms | 882.4ms | 402ms | 797ms | 1.337s |
| 8MiB | 811.74 MiB/s | 101.47 | 630.1ms | 608.8ms | 841.1ms | 1087.4ms | 391ms | 639ms | 934ms |
| 16MiB | 1084.87 MiB/s | 67.80 | 944.1ms | 921.0ms | 1296.7ms | 1570.2ms | 465ms | 784ms | 1.095s |
| 32MiB | 846.26 MiB/s | 26.45 | 2422.7ms | 2393.0ms | 2994.7ms | 3562.8ms | 1.416s | 2.27s | 3.059s |
| 64MiB | 845.69 MiB/s | 13.21 | 4845.6ms | 4832.2ms | 5916.9ms | 6967.6ms | 2.778s | 4.412s | 6.545s |

## MIXED 结果（Total）

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
|-------------|----------------------|-----------------|---------------|---------------|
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

## 与 2026-11-11 旧基线的一致性核验

| 指标 | 旧基线 (11-11) | 本轮复测 | 差异 | 判定 |
|---|---|---|---|---|
| GET 4MiB | 7202.91 MiB/s | 7145.57 MiB/s | -0.8% | **复现，真实优势**（此前“缓存假象”怀疑不成立） |
| GET 8MiB | 5708.14 MiB/s | 6640.45 MiB/s | +16% | 复现且本轮更高 |
| GET 其余 8 档 | — | — | <4% | 两轮高度一致 |
| PUT ≥4MiB（5 档） | 560/818/1063/853/862 | 564/812/1085/846/846 | <3% | 铁稳，跨轮可比 |
| PUT 小对象（4 档） | 0.80/2.81/11.81/54.44 | 0.88/2.76/10.80/72.44 | ±9~33% | **小对象 PUT 有抖动**（avg 与 P50 双峰背离，如 1KiB P50=16ms vs avg=73.5ms），跨轮比趋势不比点值 |
| MIXED 全档（10 档） | — | — | <3% | 逐档复现 |

## 对 RustFS 的对比要点（被测：RustFS @d69742b，2026.11.21~nightly，同集群同方法论同日 30/30 轮）

- **GET**: ≤1MiB 基本打平（0.91-0.98）；128KiB RustFS +12%；**4MiB 0.53x / 8MiB 0.61x 为真实差距**（MinIO 甜点区）；≥16MiB RustFS 1.02-1.14x 领先，且大对象延迟显著更低（32MiB P50 612ms vs 910ms）
- **PUT**: ≥4MiB RustFS **1.23-1.68x 铁稳领先**；4KiB/16KiB +11~18%；128KiB 1.1~1.5x（视 MinIO 抖动）；**1MiB 0.73x 唯一明显落后**
- **MIXED**: 小/中尺寸 0.45-0.65x（结构性差距：warp mixed 含 DELETE+写，元数据路径开销）；≥16MiB 1.01-1.07x
- **RustFS 优化优先级建议**（按差距×确定性）: ① PUT 1MiB（0.73x）→ ② GET 4-8MiB 读路径（0.53-0.61x，可研究 MinIO 该区间实现）→ ③ MIXED 小对象 DELETE/元数据路径（~0.5x，2026-11-21 nightly 已开始改善）

## 原始数据

- 压测工具包: rustfs/auto-testing nightly release `rustfs-bench-kit.zip`（README 含复现步骤与踩坑指南）
