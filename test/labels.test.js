const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseReport } = require('../build');
const { shortLabel, seriesLegend } = require('../src/labels');

function load(name) {
  const file = path.join(__dirname, '..', 'reports', name);
  return parseReport(fs.readFileSync(file, 'utf8'), name);
}

test('short labels name a nightly, a release, and the MinIO baseline', () => {
  const nightly = load('2026-12-08.md');
  const release = load('Release-1-0-7.md');
  const preview = load('Release-1-0-5.md');
  const minio = load('minio-baseline.md');

  assert.equal(shortLabel(nightly), '2026-12-08');
  assert.equal(shortLabel(release), 'Release-1-0-7');
  assert.equal(shortLabel(preview), 'Release-1-0-5-preview-1');
  assert.equal(shortLabel(minio), 'MinIO Baseline');

  assert.equal(seriesLegend(release, 'A'), 'A · Release-1-0-7');
  assert.equal(seriesLegend(nightly, 'B'), 'B · 2026-12-08');
  assert.equal(seriesLegend(minio, 'ref'), 'MinIO Baseline');
});

test('rendered legends never use the long report title', () => {
  const dir = path.join(__dirname, '..', 'reports');
  const files = fs.readdirSync(dir).filter(name => name.endsWith('.md'));
  assert.ok(files.length >= 1);
  for (const name of files) {
    const report = load(name);
    const legends = ['A', 'B', 'ref'].map(role => seriesLegend(report, role));
    for (const legend of legends) {
      assert.equal(legend.includes(report.title), false, `${name} legend reused the long title: ${legend}`);
      assert.equal(/Benchmark Report|4×4|4x4|RELEASE\./i.test(legend), false, legend);
    }
  }
});
