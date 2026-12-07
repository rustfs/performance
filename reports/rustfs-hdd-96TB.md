<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# RustFS 96 TB HDD — 4 nodes, 96 drives, two warp clients

- **Date**: 2026-11-25
- **Environment**: 4 nodes × 24 × 1 TB HDD (96 drives), 8 erasure sets × 12 drives, EC parity 3, 32 vCPU and 62.8 GiB RAM per node, two warp v1.8.2 clients. Object-size labels include total client concurrency (`256c` = 256 clients).
- **Concurrency**: 128 and 256 (see size label)
- **Duration**: 5m
- **Note**: The 256-client 256 MiB PUT row is a rerun after `RUSTFS_OBJECT_LOCK_ACQUIRE_TIMEOUT` was raised from 5s to 30s. The first attempt returned 503 `namespace_lock_timeout` and is not the number in the table.

### GET（MiB/s）

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 64MiB · 128c | 11351.78 | 177.37 | 734.4ms | 578.5ms | 1360.2ms | 2798.9ms | 153ms | 766ms | 7.004s |
| 64MiB · 256c | 11477.99 | 179.34 | 1430.3ms | 1183.7ms | 2712.8ms | 4096.6ms | 209ms | 947ms | 8.253s |
| 128MiB · 128c | 11377.31 | 88.89 | 1434.4ms | 1192.2ms | 2469.2ms | 4571.2ms | 286ms | 1.325s | 8.604s |
| 128MiB · 256c | 11469.43 | 89.60 | 2856.7ms | 2517.4ms | 4806.4ms | 7366.1ms | 287ms | 984ms | 6.4s |
| 256MiB · 128c | 11582.39 | 45.24 | 2795.2ms | 2517.6ms | 4441.9ms | 7539.8ms | 505ms | 2.129s | 5.884s |
| 256MiB · 256c | 11518.90 | 45.00 | 5631.1ms | 4938.4ms | 9534.0ms | 15713.4ms | 505ms | 2.172s | 4.743s |

### PUT（MiB/s）

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 64MiB · 128c | 1876.32 | 29.32 | 4306.4ms | 4300.0ms | 5012.7ms | 5824.4ms | 3.509s | 4.891s | 7.016s |
| 64MiB · 256c | 2042.48 | 31.91 | 7870.7ms | 7608.7ms | 10280.4ms | 12536.2ms | 5.494s | 8.5s | 16.498s |
| 128MiB · 128c | 2164.41 | 16.91 | 7470.8ms | 7489.5ms | 8330.5ms | 9126.5ms | 3.876s | 5.399s | 6.943s |
| 128MiB · 256c | 1971.61 | 15.61 | 17309.8ms | 16092.3ms | 25649.0ms | 29574.9ms | 5.863s | 12.259s | 19.45s |
| 256MiB · 128c | 2336.39 | 9.13 | 13802.9ms | 13923.2ms | 15083.2ms | 16049.5ms | 3.902s | 5.638s | 7.09s |
| 256MiB · 256c | 1573.28 | 6.15 | 45181.3ms | 46396.1ms | 59432.4ms | 66405.8ms | 8.939s | 21.78s | 46.249s |

† put-256MiB-c256：原生轮 warp=0 完成但含 **437 个 503 错误**（命名空间锁竞争，见 §4.1），吞吐被污染（985 MiB/s）；表中数值为锁预算修复后（RUSTFS_OBJECT_LOCK_ACQUIRE_TIMEOUT=30）的**干净复测轮**，无错误。TTFB 为复测轮实测值。

### MIXED（MiB/s；warp 默认 45% GET + 55% PUT）

| Object Size | Total Throughput | Total obj/s | GET Avg Latency | PUT Avg Latency |
| --- | --- | --- | --- | --- |
| 64MiB · 128c | 5523.80 | 143.79 | 209.3ms | 3275.4ms |
| 64MiB · 256c | 5775.60 | 150.39 | 359.5ms | 7042.0ms |
| 128MiB · 128c | 5643.12 | 73.40 | 483.2ms | 7317.6ms |
| 128MiB · 256c | 5757.21 | 74.87 | 671.5ms | 16050.2ms |
| 256MiB · 128c | 5556.05 | 36.02 | 938.6ms | 16716.0ms |
| 256MiB · 256c | 5503.04 | 35.60 | 1182.6ms | 37454.9ms |

## 3. 饱和度定位（本环境墙在哪）

采样器（客户端 NIC 5s 粒度、节点盘+NIC 10s 粒度）全程记录：

| 层 | 容量 | 实测峰值 | 利用率 | 判定 |
|---|---|---|---|---|
| warp 客户端 NIC ×2 | 各 45 Gb/s | RX 54.6 / 56.0 Gb/s | ≈100%+（含突发计量） | **打满** |
| rustfs 节点 NIC ×4 | 各 45 Gb/s | TX 44.3–44.9 Gb/s | **98%+** | **打满** |
| 节点磁盘读（24 盘聚合） | 单盘 150 MBps × 24 = **3.6 GB/s** 理论 | 峰值 **2.6–2.65 GB/s/台 ≈ 理论的 73%**（rIOPS ~12k / 36k 上限） | 实盘参与、未触顶 | 未满 |
| 节点磁盘写 | 同上 | 峰值 ~915 MB/s/台（wIOPS ~11-12k / 36k 上限，~25% 理论带宽） | 未触顶 | 未满 |

**核心结论**：
1. **GET 11.35–11.58 GiB/s 与尺寸/并发完全无关**，瓶颈 = 网络 fabrics：2 客户端 + 4 节点共 6 个 45 Gb/s 端点全部饱和，且 EC 跨节点读放大明显（节点 TX 总量 ≈ 客户端实收 × 1.85）。96 盘相比 24 盘（11.4 GiB/s 峰值）零提升佐证墙不在盘；磁盘读峰值为单节点理论带宽（3.6 GB/s）的 ~73%，仍有余量但比直觉更接近
2. **PUT 1.9–2.3 GiB/s**，相比 4×6 环境峰值 2.10 GiB/s 仅 +11%，写路径受命名空间锁与 EC 写放大限制，磁盘写（全集群峰 ~3.6 GB/s，为 96 盘理论写带宽 86.4 GB/s 的 4%）未触顶
3. **MIXED 稳定 5.5–5.8 GiB/s**，PUT 半区的锁排队主导总吞吐（PUT Avg 延迟 3.3s→37.5s 随尺寸/并发增长；GET 半区保持 0.2–1.2s）

## Saturation notes

On this run, GET throughput stayed near 11.4–11.6 GiB/s across object size and concurrency, while the two clients and four nodes saturated 45 Gb/s links. PUT stayed near 1.9–2.3 GiB/s. MIXED stayed near 5.5–5.8 GiB/s. Disk read and write peaks were below the rated aggregate of the drives.
