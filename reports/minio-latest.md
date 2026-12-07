<!-- Sanitized for the public performance site. Lab hostnames, addresses, credentials, and jump-host paths were removed. -->

# MinIO Benchmark (latest)

- **Environment**: 4-node MinIO cluster, warp v1.8.2, concurrency 64, 5m rounds. A 2026-09-29 supplement below adds 32 KiB, 64 KiB, and 128 MiB on the same topology.
- **日期**: 2026-09-26（15:34–19:15 UTC）
- **并发**: 64；单轮：5m；轮间间隔：60s；GET objects：2500；bucket：`warp-benchmark-bucket`
- **方法**: GET 全部尺寸 → PUT 全部尺寸 → MIXED 全部尺寸（warp mixed 默认 45% GET + 55% PUT）
- **脚本**: rustfs/auto-testing `rustfs_performance_test.sh --step 5` → `rustfs_performance_testing.sh`（与 RustFS 性能测试 workflow 同一脚本、同一默认参数）
- **轮次**: selected=30; parsed=30; failed=0

## GET 结果

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|----------|----------|-----------|-------------|-----|-----|-----|----------|----------|-----------|
| 1KiB | 15.61 MiB/s | 15982.85 | 4.0ms | 3.6ms | 5.9ms | 9.8ms | 4ms | 10ms | 44ms |
| 4KiB | 61.91 MiB/s | 15849.22 | 4.0ms | 3.6ms | 5.9ms | 9.4ms | 4ms | 9ms | 668ms |
| 16KiB | 238.48 MiB/s | 15262.44 | 4.1ms | 3.7ms | 6.1ms | 9.7ms | 4ms | 10ms | 553ms |
| 128KiB | 1655.86 MiB/s | 13246.91 | 4.8ms | 4.4ms | 6.9ms | 11.0ms | 5ms | 11ms | 274ms |
| 1MiB | 6576.01 MiB/s | 6576.01 | 9.7ms | 9.2ms | 13.9ms | 24.9ms | 8ms | 15ms | 226ms |
| 4MiB | 277.69 MiB/s | 69.42 | 929.8ms | 799.6ms | 1240.1ms | 3801.4ms | 926ms | 3.796s | 8.905s |
| 8MiB | 309.02 MiB/s | 38.63 | 1663.0ms | 1598.5ms | 2046.0ms | 4717.4ms | 944ms | 4.005s | 6.505s |
| 16MiB | 497.92 MiB/s | 31.12 | 2083.0ms | 1809.9ms | 3343.4ms | 5640.9ms | 999ms | 4.381s | 6.102s |
| 32MiB | 496.45 MiB/s | 15.51 | 4126.1ms | 3849.8ms | 5936.8ms | 8490.5ms | 922ms | 4.003s | 5.905s |
| 64MiB | 452.35 MiB/s | 7.07 | 8939.6ms | 8871.9ms | 11496.6ms | 14598.8ms | 943ms | 4.035s | 5.039s |

## PUT 结果

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|----------|----------|-----------|-------------|-----|-----|-----|----------|----------|-----------|
| 1KiB | 0.47 MiB/s | 485.10 | 179.8ms | 68.3ms | 649.4ms | 1228.4ms | 180ms | 1.228s | 2.232s |
| 4KiB | 1.55 MiB/s | 397.67 | 174.2ms | 18.0ms | 689.9ms | 1482.9ms | 174ms | 1.483s | 2.425s |
| 16KiB | 4.72 MiB/s | 301.80 | 237.6ms | 37.8ms | 781.3ms | 1388.4ms | 238ms | 1.388s | 2.431s |
| 128KiB | 10.85 MiB/s | 86.83 | 752.6ms | 704.4ms | 1534.0ms | 2335.0ms | 752ms | 2.335s | 5.6s |
| 1MiB | 49.86 MiB/s | 49.86 | 1299.3ms | 1252.2ms | 2127.9ms | 2905.3ms | 1.298s | 2.904s | 5.298s |
| 4MiB | 95.92 MiB/s | 23.98 | 2667.1ms | 2588.4ms | 3907.0ms | 4621.4ms | 2.663s | 4.617s | 11.461s |
| 8MiB | 181.68 MiB/s | 22.71 | 2848.0ms | 2719.6ms | 3907.1ms | 5483.6ms | 2.834s | 5.471s | 10.292s |
| 16MiB | 275.13 MiB/s | 17.20 | 3756.8ms | 3698.8ms | 4946.8ms | 6462.8ms | 3.713s | 6.427s | 9.99s |
| 32MiB | 294.37 MiB/s | 9.20 | 7101.6ms | 6959.0ms | 8741.8ms | 10185.9ms | 5.769s | 8.698s | 13.192s |
| 64MiB | 520.89 MiB/s | 8.14 | 7898.9ms | 7737.9ms | 9710.1ms | 11190.4ms | 6.504s | 9.466s | 16.777s |

## MIXED 结果（Total 口径）

| 对象尺寸 | Total 平均吞吐 | Total 平均 obj/s | Mixed-GET Avg | Mixed-PUT Avg |
|----------|---------------|------------------|----------------|----------------|
| 1KiB | 1.02 MiB/s | 1734.92 | 2.9ms | 234.7ms |
| 4KiB | 4.24 MiB/s | 1807.65 | 2.8ms | 226.1ms |
| 16KiB | 11.56 MiB/s | 1233.45 | 2.6ms | 368.9ms |
| 128KiB | 28.73 MiB/s | 382.96 | 1.8ms | 1101.5ms |
| 1MiB | 156.52 MiB/s | 260.81 | 2.4ms | 1635.9ms |
| 4MiB | 225.01 MiB/s | 93.70 | 765.7ms | 2349.3ms |
| 8MiB | 240.79 MiB/s | 50.12 | 1408.5ms | 4323.5ms |
| 16MiB | 396.77 MiB/s | 41.22 | 2045.1ms | 4198.8ms |
| 32MiB | 360.20 MiB/s | 18.63 | 4174.4ms | 10340.2ms |
| 64MiB | 461.49 MiB/s | 11.88 | 8497.0ms | 9522.2ms |

## 备注

- GET ≥4MiB 吞吐骤降至 ~280–500 MiB/s，且 TTFB avg 稳定在 ~930ms（1MiB 时仅 8ms），即请求需等待约 1 秒才开始返回数据；与 2026-08-09 的 `minio.md` 记录（4MiB GET 1812 MiB/s）相比退化明显，建议核查该集群的磁盘类型、页面缓存条件与 EC 读路径。
- 同口径的 RustFS 1.0.0 参照（2026-09-17，rustfs/rustfs run 35199132572，30/30 成功）：小对象 GET（≤128KiB）两者相当；PUT 全线与 ≥4MiB 的 GET/MIXED，RustFS 领先约 2–21 倍。

## 补测：32KiB / 64KiB / 128MiB（2026-09-29）

- **日期**: 2026-09-29（32KiB 02:08–02:27 UTC；128MiB 03:15–04:01 UTC；64KiB 04:35–04:55 UTC）
- **方法**: 与上文完全一致（get → put → mixed；并发 64；单轮 5m；轮间 60s；GET objects：2500；同一驱动脚本）
- **轮次**: 各 selected=3; parsed=3; failed=0

### GET 补测

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|----------|----------|-----------|-------------|-----|-----|-----|----------|----------|-----------|
| 32KiB | 464.97 MiB/s | 14879.14 | 4.2ms | 3.8ms | 6.2ms | 9.9ms | 4ms | 10ms | 290ms |
| 64KiB | 926.95 MiB/s | 14831.24 | 4.3ms | 4.0ms | 5.9ms | 9.2ms | 4ms | 9ms | 616ms |
| 128MiB | 523.34 MiB/s | 4.09 | 15447.9ms | 15705.0ms | 19147.7ms | 21656.8ms | 789ms | 2.71s | 5.355s |

### PUT 补测

| 对象尺寸 | 平均吞吐 | 平均 obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB 最差 |
|----------|----------|-----------|-------------|-----|-----|-----|----------|----------|-----------|
| 32KiB | 3.94 MiB/s | 126.15 | 522.1ms | 559.2ms | 960.4ms | 1451.5ms | 522ms | 1.451s | 2.508s |
| 64KiB | 5.35 MiB/s | 85.63 | 759.6ms | 726.2ms | 1525.0ms | 2225.0ms | 760ms | 2.225s | 3.93s |
| 128MiB | 635.74 MiB/s | 4.97 | 12733.3ms | 12594.4ms | 15271.5ms | 16701.1ms | 6.211s | 9.336s | 15.009s |

### MIXED 补测（Total 口径）

| 对象尺寸 | Total 平均吞吐 | Total 平均 obj/s | Mixed-GET Avg | Mixed-PUT Avg |
|----------|---------------|------------------|---------------|----------------|
| 32KiB | 10.53 MiB/s | 561.44 | 2.3ms | 752.1ms |
| 64KiB | 15.21 MiB/s | 405.69 | 1.7ms | 1062.8ms |
| 128MiB | 507.50 MiB/s | 6.50 | 14887.8ms | 18077.6ms |

### 补测结论

- **32KiB / 64KiB**（补齐主表 16KiB→128KiB 尺寸空档）：GET obj/s 稳定在 ~15k 请求率瓶颈区（32KiB 464.97 MiB/s、64KiB 926.95 MiB/s），与主表 16KiB、128KiB 锚点对照吞吐平滑单调，无异常点；PUT 3.94 / 5.35 MiB/s（P50 559ms / 726ms、尾部 2.5s / 3.9s）延续小对象写延迟约束形态。
- **128MiB**（延伸至主表之上最大对象）：PUT 635.74 MiB/s 为全部尺寸最高，大对象写入接近带宽上限；GET 523.34 MiB/s；延迟随对象大小线性增长（GET P50 15.7s / PUT P50 12.6s），无拐点退化。
- 三轮补测与上文 30 轮数据同脚本同参数，可直接并表对照。
