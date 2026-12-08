# RustFS 4×4 SSD Benchmark Report (Release 1.0.7, 2026-11-26)

## 1. Version Info

```
rustfs 1.0.7
build time   : 2026-11-26 03:54:32 +00:00
build profile: release
build os     : linux-x86_64
build target : x86_64-unknown-linux-gnu
rust version : rustc 1.100.0 (0ef1bc386 2026-11-09)
rust channel : stable-x86_64-unknown-linux-gnu
git branch   :
git commit   : 03c8a1733d57a6ffc3095f63f765d396f5d04a3a
git tag      : 1.0.7
git status   :
```

- Release: [1.0.7](https://github.com/rustfs/rustfs/releases/tag/1.0.7) (published 2026-11-26)
- Package: `rustfs-linux-x86_64-gnu-v1.0.7.deb`

## 2. Benchmark Data

- Environment: pf 4×4 — rustfs-node1-4 × 4×200G SSD (PremiumV2, 5000 IOPS / 150 MBps each, 16-drive EC set, EC:4 default), AMD EPYC 9V45 / 4 vCPU / 7.7 GiB per node, XFS
- Tool: warp v1.8.2 (d9f7173e8c9b), single client
- Method: GET/PUT/Mixed × 10 sizes (1KiB–64MiB) × 64 concurrent × 5 min/round × 60s interval × 2500 staged GET objects
- Rounds: **30/30 parsed, 0 failed** (2026-11-26, UTC)

### GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 8.06 MiB/s | 8205.52 | 7.8ms | 7.4ms | 10.6ms | 15.2ms | 8ms | 15ms | 219ms |
| 4KiB | 32.49 MiB/s | 8316.48 | 7.7ms | 7.5ms | 10.0ms | 13.8ms | 8ms | 14ms | 386ms |
| 16KiB | 124.86 MiB/s | 7990.82 | 8.0ms | 7.7ms | 10.4ms | 14.9ms | 8ms | 15ms | 317ms |
| 128KiB | 850.70 MiB/s | 6937.50 | 9.2ms | 8.9ms | 12.1ms | 17.0ms | 9ms | 17ms | 163ms |
| 1MiB | 2140.22 MiB/s | 2140.22 | 29.1ms | 28.4ms | 36.8ms | 49.9ms | 28ms | 48ms | 266ms |
| 4MiB | 3760.11 MiB/s | 940.03 | 68.1ms | 65.7ms | 89.1ms | 119.1ms | 57ms | 102ms | 703ms |
| 8MiB | 3997.18 MiB/s | 499.65 | 128.5ms | 124.0ms | 166.2ms | 240.1ms | 98ms | 193ms | 1.024s |
| 16MiB | 4104.18 MiB/s | 256.51 | 253.6ms | 229.8ms | 361.2ms | 712.9ms | 175ms | 619ms | 2.423s |
| 32MiB | 3238.67 MiB/s | 101.21 | 632.9ms | 619.3ms | 803.0ms | 1097.0ms | 499ms | 877ms | 2.378s |
| 64MiB | 2691.79 MiB/s | 42.06 | 1517.4ms | 1497.2ms | 1833.4ms | 2223.6ms | 1.284s | 1.708s | 3.015s |

### PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
|-------------|----------------|-----------|-------------|-----|-----|-----|----------|----------|------------|
| 1KiB | 0.67 MiB/s | 685.81 | 93.5ms | 87.6ms | 117.5ms | 239.1ms | 94ms | 239ms | 390ms |
| 4KiB | 2.62 MiB/s | 671.48 | 94.5ms | 88.3ms | 118.8ms | 240.8ms | 94ms | 241ms | 565ms |
| 16KiB | 10.11 MiB/s | 647.16 | 98.9ms | 91.6ms | 129.5ms | 231.3ms | 99ms | 231ms | 469ms |
| 128KiB | 67.87 MiB/s | 542.99 | 117.8ms | 111.4ms | 153.3ms | 252.9ms | 118ms | 253ms | 590ms |
| 1MiB | 312.17 MiB/s | 312.17 | 228.7ms | 217.5ms | 316.0ms | 429.6ms | 228ms | 429ms | 1.027s |
| 4MiB | 899.78 MiB/s | 224.95 | 284.5ms | 275.2ms | 357.3ms | 483.0ms | 281ms | 479ms | 1.172s |
| 8MiB | 1288.06 MiB/s | 161.01 | 396.8ms | 388.3ms | 491.1ms | 609.6ms | 367ms | 567ms | 1.102s |
| 16MiB | 1648.96 MiB/s | 103.06 | 619.1ms | 606.9ms | 767.9ms | 943.7ms | 552ms | 844ms | 1.662s |
| 32MiB | 1120.87 MiB/s | 35.03 | 1829.0ms | 1823.7ms | 2066.1ms | 2345.9ms | 1.414s | 1.877s | 2.381s |
| 64MiB | 1056.07 MiB/s | 16.50 | 3882.6ms | 3887.4ms | 4391.7ms | 5129.9ms | 2.943s | 4.181s | 6.009s |

### MIXED Results (warp default mix: GET/PUT/DELETE/STAT)

| Object Size | Total Throughput | Total obj/s | GET Avg Latency | PUT Avg Latency |
|-------------|------------------|-------------|-----------------|-----------------|
| 1KiB | 0.50 MiB/s | 860.78 | 46.3ms | 127.1ms |
| 4KiB | 2.02 MiB/s | 860.03 | 46.4ms | 129.0ms |
| 16KiB | 7.67 MiB/s | 818.49 | 48.6ms | 135.1ms |
| 128KiB | 61.95 MiB/s | 826.01 | 46.5ms | 139.5ms |
| 1MiB | 399.39 MiB/s | 665.65 | 54.4ms | 208.1ms |
| 4MiB | 1203.23 MiB/s | 501.35 | 77.5ms | 272.6ms |
| 8MiB | 1631.50 MiB/s | 339.92 | 122.3ms | 425.8ms |
| 16MiB | 2325.12 MiB/s | 242.18 | 187.1ms | 605.3ms |
| 32MiB | 2057.75 MiB/s | 107.18 | 312.6ms | 2223.4ms |
| 64MiB | 2176.67 MiB/s | 56.65 | 658.6ms | 4007.7ms |
