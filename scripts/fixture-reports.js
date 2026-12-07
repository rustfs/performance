#!/usr/bin/env node
/**
 * Write a sample src/reports.json for checking the UI: 13 nightly runs with one
 * missing night, one release and the real MinIO baseline. It exists only so
 * Compare and Trends can be checked before real nightly reports are published.
 *
 *   npm run fixture     # overwrite src/reports.json with sample data
 *   npm run build       # put the real index back (always do this before committing)
 */
const fs = require('fs');
const path = require('path');
const { buildReports } = require('../build');

const out = path.join(__dirname, '..', 'src', 'reports.json');
const real = buildReports(path.join(__dirname, '..', 'reports'));
const base = real.find(r => r.get.length && r.put.length) || real[0];
if (!base) {
  console.error('No report in reports/ to derive the sample from.');
  process.exit(1);
}

let seed = 7;
const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const jitter = (rows, f) => rows.map(r => {
  const o = { ...r };
  for (const k of Object.keys(o)) {
    if (k === 'size' || o[k] == null) continue;
    const latency = /_ms$/.test(k);
    const m = latency ? (1 / f) * (0.95 + rnd() * 0.1) : f * (0.95 + rnd() * 0.1);
    o[k] = +(o[k] * m).toFixed(2);
  }
  return o;
});

const sample = { environment: null, software: null, tool: null, method: null, note: 'Sample data' };
const reports = [...real];
for (let i = 0; i < 14; i++) {
  if (i === 9) continue; // a missing night must show as a gap
  const date = new Date(Date.UTC(2026, 10, 22 + i)).toISOString().slice(0, 10);
  const f = 1.05 + i * 0.012;
  reports.push({
    ...base, ...sample,
    id: date, date, kind: 'nightly',
    title: 'RustFS nightly build performance testing report (sample data)',
    run_url: `https://github.com/rustfs/rustfs/actions/runs/${1000 + i}`,
    config: { concurrency: 64, duration: '5m' },
    version: 'rustfs @759e104\nbuild profile: release\ngit branch   : main',
    get: jitter(base.get, f), put: jitter(base.put, f * 0.9), mixed: jitter(base.mixed, f),
  });
}
reports.push({
  ...base, ...sample,
  id: 'rustfs-sample-release', date: '2026-11-30', kind: 'snapshot',
  title: 'RustFS release benchmark (sample data)',
  get: jitter(base.get, 1.12), put: jitter(base.put, 1.0), mixed: jitter(base.mixed, 1.1),
});

fs.writeFileSync(out, JSON.stringify(reports, null, 2) + '\n');
console.log(`wrote ${reports.length} reports (sample data) to src/reports.json. Run "npm run build" before committing.`);
