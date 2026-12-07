<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# RustFS 48 TB HDD — 4 nodes, 24 drives

- **Note**: 4 nodes × 6 × 2 TB HDD, 2 erasure sets × 12 drives, EC parity 3, 32 vCPU and 62.8 GiB RAM per node, warp v1.8.2, concurrency 128, 5m rounds. Run window 2026-11-24.

- **Warp**: v1.8.2. Client NIC was not the limit on the recorded GET peak.
- **日期**: 2026-11-24（03:53–07:45 UTC）
- **被测软件**: rustfs **2026.11.24~nightly @616dbda**（CI run [45295225185](https://github.com/rustfs/rustfs/actions/runs/45295225185)，commit `616dbda0bf790e9dcdeeb691262237c18aec3f5`，分支 **release/1.0.7**，build 2026-11-24 00:15:51 UTC，GNU/x86_64 release）
- **轮次**: selected=18; parsed=18; failed=0（每轮 warp=0 capture=0 认证通过）

## 1. 环境配置

| Item | 值 |
|---|---|
| Software | rustfs 2026.11.24~nightly **@616dbda**（build 2026-11-24，release/1.0.7） |
| Hardware | 4 nodes ×（**AMD EPYC 9V45** 96-Core · **32 vCPU**（1 thread/core）· **62.8 GiB RAM** · no swap · kernel 7.0.0-1020-azure） |
| Disks | **6 × 2TB per node**，Azure **Standard HDD** 级（设备名呈 NVMe 形态，后端为网络盘），**单盘规格：Max IOPS 500 / Max throughput 60 MBps**，XFS，挂载 `/data/rustfs1-6` |
| Topology & EC | 4 nodes · 24 drives · **2 erasure sets × 12 drives** · EC:3 · `:9000/:9001` |
| Workload | GET/PUT/Mixed × **6 sizes（1KiB · 1MiB · 64MiB · 128MiB · 256MiB · 512MiB）** · **128 concurrent** · 5 min/round · 2500 staged GET objects · 60 s pause · 顺序 GET→PUT→MIXED |

## 2. 结果

### GET

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 21.38 MiB/s | 21889.55 | 5.6ms | 5.4ms | 7.4ms | 10.0ms | 6ms | 10ms | 580ms |
| 1MiB | 8192.49 MiB/s | 8192.49 | 15.6ms | 15.1ms | 19.1ms | 29.0ms | 15ms | 27ms | 302ms |
| 64MiB | 11993.79 MiB/s | 187.40 | 683.8ms | 587.8ms | 1181.9ms | 2145.0ms | 39ms | 85ms | 357ms |
| 128MiB | 11437.77 MiB/s | 89.36 | 1446.3ms | 1106.2ms | 2803.6ms | 5658.1ms | 147ms | 928ms | 12.095s |
| 256MiB | 8823.43 MiB/s | 34.47 | 3725.6ms | 3630.8ms | 5599.3ms | 7034.7ms | 2.047s | 3.792s | 9.096s |
| 512MiB | 7168.26 MiB/s | 14.00 | 9049.1ms | 8425.4ms | 14995.2ms | 17803.1ms | 3.147s | 6.148s | 9.623s |

### PUT

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.59 MiB/s | 609.19 | 229.0ms | 233.4ms | 419.4ms | 598.5ms | 229ms | 598ms | 2.062s |
| 1MiB | 386.97 MiB/s | 386.97 | 335.6ms | 346.4ms | 580.1ms | 815.0ms | 335ms | 814ms | 2.327s |
| 64MiB | 1458.39 MiB/s | 22.79 | 5731.3ms | 5637.5ms | 9406.8ms | 10161.2ms | 4.37s | 8.072s | 11.632s |
| 128MiB | 1771.26 MiB/s | 13.84 | 9237.2ms | 9631.7ms | 14170.9ms | 15337.6ms | 4.772s | 8.507s | 10.587s |
| 256MiB | 1585.94 MiB/s | 6.20 | 21960.7ms | 21430.9ms | 34154.9ms | 35693.3ms | 6.887s | 13.09s | 46.299s |
| 512MiB | 2101.66 MiB/s | 4.10 | 30508.7ms | 31409.4ms | 41083.5ms | 43060.9ms | 5.179s | 8.341s | 10.41s |

### MIXED（Total；warp 默认 45% GET + 55% PUT）

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
|-------------|----------------------|-----------------|---------------|---------------|
| 1KiB | 0.77 MiB/s | 1307.59 | 2.2ms | 132.4ms |
| 1MiB | 502.69 MiB/s | 837.81 | 6.5ms | 166.2ms |
| 64MiB | 4202.05 MiB/s | 109.36 | 102.8ms | 3860.3ms |
| 128MiB | 3368.30 MiB/s | 43.82 | 354.4ms | 11198.4ms |
| 256MiB | 3097.39 MiB/s | 20.12 | 755.5ms | 29055.2ms |
| 512MiB | 3061.16 MiB/s | 9.89 | 1626.9ms | 66699.7ms |

## 3. 观察

1. **GET 峰值在 64MiB 档 ~11.7 GiB/s**（64–128MiB 平台期），随后随对象增大回落（512MiB 7.0 GiB/s）；1KiB 21,890 obj/s（P50 5.4ms）
2. **PUT 大对象峰值 512MiB 档 2.05 GiB/s**；PUT 1MiB 387 MiB/s 与 4×4 NVMe 轮（385 MiB/s @64 并发）持平——**1MiB 写路径未随盘数×并发扩展**（GET 同档 2.6×），读写扩展性不对称是最明显的结构性观察点
3. **客户端网卡非瓶颈**：GET 峰值 ~100 Gb/s 已超客户端 NIC 标称 75 Gb/s 仍未压平，且 64MiB→512MiB 吞吐递减形态指向集群侧而非客户端
4. **缓存效应提示**：单盘规格 60 MBps × 24 盘 ≈ 1.4 GB/s 裸带宽，而实测 GET 11.7 GiB/s / PUT 2.1 GiB/s 显著超出——Azure 宿主缓存（预灌 2500 对象的 staged 数据 + 页缓存）参与明显，续测冷数据前建议 drop caches 或加大数据集
5. 512MiB 档 GET P99 17.8s、MIXED PUT avg 66.7s：128 并发下大对象已触到 HDD 聚合带宽墙，属预期拐点

## 4. 原始数据
