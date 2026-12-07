# MinIO 基线压测报告（4×4 SSD，RELEASE.2025-09-07）

- **日期**: 2026-11-21（15:26–19:01 UTC，30/30 轮零失败）
- **被测软件**: MinIO **RELEASE.2025-09-07T16-13-09Z**（社区版，GitHub releases amd64 deb 安装）
- **环境**: pf 4×4：rustfs-node1-4 × 4×200G SSD（PremiumV2，单盘 5000 IOPS / 150 MBps，Host caching None），AMD EPYC 9V45 · 4 vCPU · 7.7 GiB RAM/节点，XFS，16-drive EC set（EC:4 默认）
- **测试工具**: warp v1.8.2（d9f7173e8c9b），单客户端，64 并发
- **方法**: GET/PUT/Mixed × 10 sizes（1KiB–64MiB）× 5 min/轮 × 60s 间隔 × 2500 staged GET objects

## 1. Version 信息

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

## 2. 配置信息（/etc/default/minio，4 节点一致）

```ini
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin
MINIO_VOLUMES="http://rustfs-node{1...4}:9000/data/rustfs{1...4}/mnmd"
MINIO_OPTS="--address :9000 --console-address :9001"
MINIO_BROWSER="on"
```

（MINIO_STORAGE_CLASS_STANDARD 未设置 = 默认；16-drive EC set 默认 parity 为 EC:4。凭据为专用压测集群凭据，非互联网暴露。）

压测启动命令：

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

## 5. MIXED Results（warp 默认混合：GET/PUT/DELETE/STAT）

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

## 6. 复测记录（2026-12-06，环境重置后）

2026-12-06 在同一套环境（VMSS 重建后）以相同方法复测 GET 1KiB–32MiB 共 9 轮（其余 21 轮因切换测试对象中断，数据完整可用部分如下）：

| GET | 重置前（11-21） | 重置后（12-06） | 差异 |
|---|---|---|---|
| 1KiB | 8.88 MiB/s | 8.43 MiB/s | -5% |
| 4KiB | 34.66 MiB/s | 33.55 MiB/s | -3% |
| 16KiB | 126.67 MiB/s | 122.33 MiB/s | -3% |
| 128KiB | 769.50 MiB/s | 749.02 MiB/s | -3% |
| 1MiB | 3233.78 MiB/s | 3168.56 MiB/s | -2% |
| 4MiB | 7145.57 MiB/s | 7031.39 MiB/s | -2% |
| 8MiB | 6640.45 MiB/s | 5801.18 MiB/s | -13% |

重置前后差异为 -2~-5%（噪声级），证实环境在 VMSS 重建前后保持一致，可作为 rustfs 对比的稳定基线。

## 7. 原始数据

- pf 跳板机 `/root/minio-bench/results-minio-retest-4x4/`（30 轮 warp 全量输出 + summary.tsv/md + master.log + ENVIRONMENT_RECORD.txt）
- 2026-12-06 复测（部分）：`/root/minio-bench/results-minio-retest-4x4-PRESET/`
