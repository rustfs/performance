const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  parseReport, parseDurationMs, parseNum, extractVersion,
  parseDailyTestReport, parseCaseRows, parseCaseSummary, buildTestResults,
} = require('../build');

test('daily manifest builder reads performance, functional, Jepsen, and DST reports by date', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rustfs-test-results-'));
  try {
    for (const category of ['pf', 'ft', 'jespen', 'dst']) {
      fs.mkdirSync(path.join(dir, category));
      fs.writeFileSync(path.join(dir, category, '2026-12-10.md'), `<!-- daily-report-section suite=${category}-suite run=1 attempt=1 -->
## ${category.toUpperCase()} Suite - PASS
- **Result**: PASS
<!-- /daily-report-section -->
`);
    }
    fs.writeFileSync(path.join(dir, 'ft', 'README.md'), 'not a daily report');
    assert.deepEqual(buildTestResults(dir).map(report => report.id), [
      'dst/2026-12-10',
      'ft/2026-12-10',
      'jespen/2026-12-10',
      'pf/2026-12-10',
    ]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('daily report parser handles hyphenated suites and case results', () => {
  const text = `# RustFS functional test reports (2026-12-10)

<!-- daily-report-section suite=scanner-perf-gate run=123 attempt=2 -->
## Scanner Perf Gate - FAIL

- **Result**: FAIL
- **Case results (2 rows)**: PASS=1, FAIL=1
- **Run**: [rustfs/auto-testing run 123, attempt 2](https://github.com/rustfs/auto-testing/actions/runs/123/attempts/2)
- **Commit**: \`0123456789abcdef0123456789abcdef01234567\`
- **Trigger**: \`workflow_run\`

### Case details

| **Case** | Status | Verdict | Detail |
| --- | --- | --- | --- |
| test_list_buckets | PASS | PASS | Lists buckets |
| status appears in case text | FAILURE | FAIL | Scanner &#124; handles failures |
| short row | PASS |
<!-- /daily-report-section -->

<!-- daily-report-section suite=scanner-perf-gate run=124 attempt=1 -->
## Scanner Perf Gate - PASS
- **Result**: PASS
- **Case results (1 row)**: PASS=1
<!-- /daily-report-section -->
`;
  const report = parseDailyTestReport(text, '2026-12-10.md', 'ft');

  assert.equal(report.id, 'ft/2026-12-10');
  assert.equal(report.sections.length, 2);
  assert.equal(report.sections[0].suite, 'scanner-perf-gate');
  assert.equal(report.sections[0].result, 'FAIL');
  assert.equal(report.sections[0].run_id, '123');
  assert.equal(report.sections[0].attempt, '2');
  assert.equal(report.sections[0].trigger, 'workflow_run');
  assert.equal(report.sections[0].commit, '0123456789abcdef0123456789abcdef01234567');
  assert.equal(report.sections[0].run_url, 'https://github.com/rustfs/auto-testing/actions/runs/123/attempts/2');
  assert.deepEqual(report.sections[0].cases, [
    { case: 'test_list_buckets', name: 'Lists buckets', status: 'PASS' },
    { case: 'status appears in case text', name: 'Scanner | handles failures', status: 'FAIL' },
  ]);
  assert.equal(report.sections[0].case_count, 2);
  assert.deepEqual(report.sections[0].case_counts, { PASS: 1, FAIL: 1 });
  assert.equal(report.sections[1].run_id, '124');
  assert.equal(report.sections[1].attempt, '1');
  assert.equal(report.sections[1].suite, 'scanner-perf-gate');
  assert.equal(report.sections[1].case_count, 1);
});

test('case parser decodes escaped markdown table content', () => {
  assert.deepEqual(parseCaseRows(`| Case | Name | Status |
| --- | --- | --- |
| test_name | A &amp; B &lt; C | SKIPPED |
`), [{ case: 'test_name', name: 'A & B < C', status: 'SKIPPED' }]);
});

test('case parser normalizes common test result labels', () => {
  assert.deepEqual(parseCaseRows(`| Case | Name | Result |
| --- | --- | --- |
| passed | Passed case | PASSED |
| failed | Failed case | FAILURE |
| skipped | Skipped case | SKIP |
| missing | Missing case | MISSING |
`), [
    { case: 'passed', name: 'Passed case', status: 'PASS' },
    { case: 'failed', name: 'Failed case', status: 'FAIL' },
    { case: 'skipped', name: 'Skipped case', status: 'SKIPPED' },
    { case: 'missing', name: 'Missing case', status: 'NOT_RUN' },
  ]);
});

test('case parser constrains unknown statuses to a safe label', () => {
  assert.deepEqual(parseCaseRows(`| Case | Status |
| --- | --- |
| unknown | Unexpected custom result |
`), [{ case: 'unknown', name: 'unknown', status: 'UNKNOWN' }]);
});

test('case summary parser preserves counts when detailed rows are unavailable', () => {
  assert.deepEqual(parseCaseSummary('- **Case results (11 rows)**: PASS=8, FAIL=1, SKIPPED=2'), {
    count: 11,
    counts: { PASS: 8, FAIL: 1, SKIPPED: 2 },
  });
});

test('case summary parser reads the daily outcome table', () => {
  assert.deepEqual(parseCaseSummary(`### Summary

- **Result**: FAIL

| Case outcome | Cases |
| --- | ---: |
| Passed | 8 |
| Failed | 1 |
| Skipped | 2 |
| Unknown | 1 |
| Total | 12 |

### Run metadata`), {
    count: 12,
    counts: { PASS: 8, FAIL: 1, SKIPPED: 2, UNKNOWN: 1 },
  });
});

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

test('numbered operation headings still parse', () => {
  const text = `# MinIO sample

## 3. GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 8.88 MiB/s | 9095.47 | 7.0ms | 6.3ms | 10.3ms | 17.8ms | 7ms | 18ms | 64ms |

## 4. PUT Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1KiB | 0.88 MiB/s | 896.27 | 73.5ms | 16.0ms | 263.6ms | 368.2ms | 74ms | 368ms | 571ms |

## 5. MIXED Results

| Object Size | Total Throughput | Total obj/s | GET Avg Latency | PUT Avg Latency |
| --- | --- | --- | --- | --- |
| 1KiB | 1.61 MiB/s | 2752.50 | 5.5ms | 121.3ms |
`;
  const r = parseReport(text, 'minio-baseline.md');
  assert.equal(r.kind, 'minio');
  assert.equal(r.get.length, 1);
  assert.equal(r.get[0].throughput_mib, 8.88);
  assert.equal(r.put[0].obj_per_sec, 896.27);
  assert.equal(r.mixed[0].get_avg_ms, 5.5);
  assert.equal(r.mixed[0].put_avg_ms, 121.3);
});

test('published reports parse and keep their set', () => {
  const dir = path.join(__dirname, '..', 'reports');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
  assert.ok(files.length >= 1, 'expected at least one report');
  const kinds = new Set();
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const r = parseReport(text, f);
    assert.ok(r.get.length || r.put.length, `${f} produced no rows`);
    if (f.startsWith('minio') || r.title.toLowerCase().startsWith('minio')) {
      assert.equal(r.kind, 'minio', f);
    }
    if (/^\d{4}-\d{2}-\d{2}\.md$/.test(f)) assert.equal(r.kind, 'nightly', f);
    if (!/^\d{4}-\d{2}-\d{2}\.md$/.test(f) && !r.title.toLowerCase().startsWith('minio')) {
      assert.equal(r.kind, 'snapshot', f);
    }
    kinds.add(r.kind);
  }
  assert.equal(parseReport('# RustFS nightly\n\n## GET Results\n\n| Object Size | Avg Throughput | Avg obj/s |\n| --- | --- | --- |\n| 1KiB | 1 MiB/s | 1 |\n', '2026-01-01.md').kind, 'nightly');
  assert.equal(parseReport('# RustFS 1.0.7\n\n## GET Results\n\n| Object Size | Avg Throughput | Avg obj/s |\n| --- | --- | --- |\n| 1KiB | 1 MiB/s | 1 |\n', 'rustfs-1.0.7.md').kind, 'snapshot');
  assert.equal(parseReport('# MinIO baseline\n\n## GET Results\n\n| Object Size | Avg Throughput | Avg obj/s |\n| --- | --- | --- |\n| 1KiB | 1 MiB/s | 1 |\n', 'notes.md').kind, 'minio');
  assert.ok(kinds.has('minio'));

  const baseline = parseReport(fs.readFileSync(path.join(dir, 'minio-baseline.md'), 'utf8'), 'minio-baseline.md');
  assert.equal(baseline.kind, 'minio');
  assert.equal(baseline.date, '2026-11-21');
  assert.equal(baseline.get.length, 10);
  assert.equal(baseline.put.length, 10);
  assert.equal(baseline.mixed.length, 10);
  assert.equal(baseline.get.find(row => row.size === '1KiB').throughput_mib, 8.88);
  assert.match(baseline.version, /minio version RELEASE\.2025-09-07T16-13-09Z/);
  assert.match(baseline.version, /warp version v1\.8\.2/);
});

test('setup fields and bold labels are read', () => {
  const text = `# MinIO sample

- **Date**: 2026-11-21 (15:26-19:01 UTC)
- **Software under test**: MinIO **RELEASE.2025-09-07T16-13-09Z**
- **Benchmark tool**: warp v1.8.2, single client, concurrency 64
- **Method**: GET/PUT/Mixed × 10 sizes
- **Duration**: 5m

## GET Results

| Object Size | Avg Throughput | Avg obj/s | Avg Latency | P50 | P90 | P99 | TTFB Avg | TTFB P99 | TTFB Worst |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1MiB | 10 MiB/s | 10 | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms | 1ms |
`;
  const r = parseReport(text, 'minio-sample.md');
  assert.equal(r.date, '2026-11-21');
  assert.equal(r.software, 'MinIO RELEASE.2025-09-07T16-13-09Z');
  assert.equal(r.tool, 'warp v1.8.2, single client, concurrency 64');
  assert.equal(r.method, 'GET/PUT/Mixed × 10 sizes');
  assert.equal(r.config.concurrency, 64);
  assert.equal(r.config.duration, '5m');
});

test('README-style bold concurrency label is read', () => {
  const r = parseReport('# RustFS nightly\n\n- **Concurrency**: 32\n\n## GET Results\n\n| Object Size | Avg Throughput | Avg obj/s |\n| --- | --- | --- |\n| 1MiB | 1 MiB/s | 1 |\n', '2026-08-30.md');
  assert.equal(r.config.concurrency, 32);
});
