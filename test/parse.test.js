const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseReport, parseDurationMs, parseNum, extractVersion } = require('../build');

test('parseNum strips commas and treats dashes as missing', () => {
  assert.equal(parseNum('1,401.00 MiB/s'), 1401);
  assert.equal(parseNum('**11582.39**'), 11582.39);
  assert.equal(parseNum('-'), null);
  assert.equal(parseNum('—'), null);
});

test('parseDurationMs handles ms, seconds, and minute compounds', () => {
  assert.equal(parseDurationMs('11.4ms'), 11.4);
  assert.equal(parseDurationMs('1.88s'), 1880);
  assert.equal(parseDurationMs('2m0.47s'), 120470);
  assert.equal(parseDurationMs('-'), null);
});

test('english nightly table', () => {
  const text = `# RustFS nightly build performance testing report

- **Date**: 2026-08-29
- **Run**: https://github.com/rustfs/rustfs/actions/runs/1
- Concurrency: 64; duration: 5m; sleep: 60s

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 13.89 MiB/s | 14221.13 | 4.5ms | 4.3ms | 5.6ms | 7.7ms | 4ms | 8ms | 171ms |
| 64MiB | - | - | - | - | - | - | - | - | - |

## PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 1.00 MiB/s | 1026.44 | 62.6ms | 62.8ms | 81.9ms | 173.1ms | 63ms | 173ms | 2.325s |
`;
  const r = parseReport(text, '2026-08-29.md');
  assert.equal(r.kind, 'nightly');
  assert.equal(r.date, '2026-08-29');
  assert.equal(r.config.concurrency, 64);
  assert.equal(r.config.duration, '5m');
  assert.equal(r.run_url, 'https://github.com/rustfs/rustfs/actions/runs/1');
  assert.equal(r.get.length, 2);
  assert.equal(r.get[0].throughput_mib, 13.89);
  assert.equal(r.get[0].obj_per_sec, 14221.13);
  assert.equal(r.get[1].throughput_mib, null);
  assert.equal(r.get[0].ttfb_worst_ms, 171);
  assert.equal(r.put[0].ttfb_worst_ms, 2325);
});

test('MIXED put average is not the throughput column', () => {
  const text = `# Sample

## MIXED Results

| Object Size | Total Avg Throughput | Total Avg obj/s | MIXED GET Avg | MIXED PUT Avg |
| --- | --- | --- | --- | --- |
| 1KiB | 1.36 MiB/s | 2316.31 | 9.7ms | 83.9ms |
| 16MiB | 626.58 MiB/s | 65.18 | 947.6ms | 2.289s |
`;
  const r = parseReport(text, '2026-09-27.md');
  assert.equal(r.mixed[0].throughput_mib, 1.36);
  assert.equal(r.mixed[0].obj_per_sec, 2316.31);
  assert.equal(r.mixed[0].get_avg_ms, 9.7);
  assert.equal(r.mixed[0].put_avg_ms, 83.9);
  assert.equal(r.mixed[1].put_avg_ms, 2289);
});

test('wide MIXED table maps PUT average, not P50', () => {
  const text = `# RustFS 1.0.7 sample

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1MiB | 10 MiB/s | 10 | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms |

## MIXED Results

| Object Size | Total Throughput | Total obj/s | GET Avg | GET P50 | PUT Avg | PUT P99 |
| --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 0.53 MiB/s | 908.42 | 39.3ms | 34.8ms | 126.7ms | 242.0ms |
`;
  const r = parseReport(text, 'rustfs-1.0.7.md');
  assert.equal(r.kind, 'snapshot');
  assert.equal(r.mixed[0].get_avg_ms, 39.3);
  assert.equal(r.mixed[0].put_avg_ms, 126.7);
});

test('heading level 3 and concurrency suffix', () => {
  const text = `# RustFS 96 TB HDD — sample

### GET（MiB/s）

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 64MiB · 128c | 11351.78 | 177.37 | 734.4ms | 578.5ms | 1360.2ms | 2798.9ms | 153ms | 766ms | 7.004s |
| 64MiB · 256c | 1,477.99 | 179.34 | 1.43s | 1s | 2s | 4s | 209ms | 947ms | 8.253s |
`;
  const r = parseReport(text, 'rustfs-hdd-96TB.md');
  assert.equal(r.get.length, 2);
  assert.equal(r.get[0].size, '64MiB · 128c');
  assert.equal(r.get[0].throughput_mib, 11351.78);
  assert.equal(r.get[1].throughput_mib, 1477.99);
  assert.equal(r.get[1].avg_ms, 1430);
});

test('version is rustfs --version output and is omitted when absent', () => {
  const withVersion = `# Sample

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 1 MiB/s | 1 | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms |

## RustFS version

\`\`\`text
rustfs @abc123
build time   : 2026-08-29 16:27:30 +00:00
git commit   : abc123
\`\`\`
`;
  const parsed = parseReport(withVersion, '2026-08-29.md');
  assert.match(parsed.version, /^rustfs @abc123/);
  assert.match(parsed.version, /git commit\s*:\s*abc123/);
  assert.equal(extractVersion('# Note\n\n```\necho not a version\n```\n'), null);

  const bare = parseReport(`# RustFS 1.0.7 — sample

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 1 MiB/s | 1 | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms |
`, 'rustfs-1.0.7.md');
  assert.equal(bare.kind, 'snapshot');
  assert.equal(bare.version, null);
});

test('published reports all parse and minio titles stay minio', () => {
  const dir = path.join(__dirname, '..', 'reports');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
  assert.ok(files.length >= 20);
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const r = parseReport(text, f);
    assert.ok(r.get.length || r.put.length, `${f} produced no rows`);
    if (f.startsWith('minio')) assert.equal(r.kind, 'minio', f);
    if (/^\d{4}-\d{2}-\d{2}\.md$/.test(f)) assert.equal(r.kind, 'nightly', f);
  }
  const wide = parseReport(fs.readFileSync(path.join(dir, 'rustfs-1.0.7.md'), 'utf8'), 'rustfs-1.0.7.md');
  const row = wide.mixed.find(x => x.size === '1KiB');
  assert.equal(row.put_avg_ms, 126.7);
  const hdd = parseReport(fs.readFileSync(path.join(dir, 'rustfs-hdd-96TB.md'), 'utf8'), 'rustfs-hdd-96TB.md');
  assert.equal(hdd.get.length, 6);
  assert.ok(hdd.get.every(x => x.throughput_mib > 1000));
});
