/* RustFS performance dashboard. Public, no login. Vanilla JS + Chart.js 4. */
'use strict';

const REPO = 'https://github.com/rustfs/performance';
const KINDS = [
  { id: 'nightly', label: 'Nightly', long: 'Nightly build' },
  { id: 'snapshot', label: 'Release', long: 'Release' },
  { id: 'minio', label: 'MinIO Baseline', long: 'MinIO Baseline' },
];
const OPS = ['get', 'put', 'mixed'];
const SECTION_PAGES = {
  performance: [
    { route: 'report', label: 'Reports' },
    { route: 'compare', label: 'Compare' },
    { route: 'trends', label: 'Trends' },
  ],
  function: [
    { route: 'tests', hash: 'smoke-testing', label: 'Smoke-testing' },
    { route: 'dst', label: 'DST' },
    { route: 'jespen', label: 'Jespen' },
    { route: 'chaos', label: 'Chaos' },
  ],
  security: [],
};
const VIEW_SECTION = {
  report: 'performance',
  compare: 'performance',
  trends: 'performance',
  tests: 'function',
  dst: 'function',
  jespen: 'function',
  chaos: 'function',
  security: 'security',
};

/* Metric catalogue. `key` is the field in reports.json; MIXED uses its own latency fields. */
const METRICS = {
  throughput: { key: 'throughput_mib', name: 'throughput', short: 'MiB/s', unit: 'MiB/s', higher: true, digits: 2 },
  objps: { key: 'obj_per_sec', name: 'object rate', short: 'obj/s', unit: 'obj/s', higher: true, digits: 2 },
  avg_ms: { key: 'avg_ms', name: 'average latency', short: 'Avg', unit: 'ms', higher: false, digits: 1 },
  p50_ms: { key: 'p50_ms', name: 'P50 latency', short: 'P50', unit: 'ms', higher: false, digits: 1 },
  p90_ms: { key: 'p90_ms', name: 'P90 latency', short: 'P90', unit: 'ms', higher: false, digits: 1 },
  p99_ms: { key: 'p99_ms', name: 'P99 latency', short: 'P99', unit: 'ms', higher: false, digits: 1 },
  ttfb_avg_ms: { key: 'ttfb_avg_ms', name: 'TTFB average', short: 'TTFB avg', unit: 'ms', higher: false, digits: 1 },
  ttfb_p99_ms: { key: 'ttfb_p99_ms', name: 'TTFB P99', short: 'TTFB P99', unit: 'ms', higher: false, digits: 1 },
  get_avg_ms: { key: 'get_avg_ms', name: 'GET average latency', short: 'GET avg', unit: 'ms', higher: false, digits: 1 },
  put_avg_ms: { key: 'put_avg_ms', name: 'PUT average latency', short: 'PUT avg', unit: 'ms', higher: false, digits: 1 },
};
const TREND_METRICS = {
  get: ['throughput', 'objps', 'avg_ms', 'p50_ms', 'p90_ms', 'p99_ms', 'ttfb_avg_ms', 'ttfb_p99_ms'],
  put: ['throughput', 'objps', 'avg_ms', 'p50_ms', 'p90_ms', 'p99_ms', 'ttfb_avg_ms', 'ttfb_p99_ms'],
  mixed: ['throughput', 'objps', 'get_avg_ms', 'put_avg_ms'],
};

/* Standard nightly lab setup, shown only when a report does not record its own environment. */
const STANDARD_SETUP = {
  topology: '4 nodes × 4 drives',
  disk: '200 GB NVMe SSD',
  node: '4 cores · 8 GB RAM',
  ec: 'Default',
  method: 'GET / PUT / MIXED',
  concurrency: 64,
  tool: 'warp',
  duration: '5m',
};

const FONT_MONO = '"Geist Mono", ui-monospace, Menlo, monospace';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let reports = [];
let testResults = [];
const state = {
  view: 'report',
  op: { report: 'get', compare: 'get', trends: 'get' },
  kind: null,
  id: null,
  unit: 'mib',
  a: null,
  b: null,
  ref: null,
  metric: 'throughput',
  tMetric: 'throughput',
  tSize: null,
  testCategory: 'pf',
  testDate: null,
  pdfReportId: null,
  pdfBaselineId: null,
  pdfOperation: null,
};
const charts = {};
const $ = id => document.getElementById(id);

/* ---------------- Boot ---------------- */

document.addEventListener('DOMContentLoaded', () => {
  bindChrome();
  const fonts = document.fonts
    ? Promise.all([
      document.fonts.load('500 12px "Geist Mono"'),
      document.fonts.load('400 14px Geist'),
      document.fonts.load('600 14px Geist'),
    ]).catch(() => {})
    : Promise.resolve();
  Promise.all([fonts, loadReports()]).then(([, ok]) => {
    $('load-state').hidden = true;
    if (!ok) {
      $('load-error').hidden = false;
      return;
    }
    bindViews();
    applyRoute();
    window.addEventListener('hashchange', applyRoute);
  });
});

async function loadReports() {
  try {
    const [reportsRes, testRes] = await Promise.all([
      fetch('reports.json', { cache: 'no-cache' }),
      fetch('test-results.json', { cache: 'no-cache' }),
    ]);
    if (!reportsRes.ok) throw new Error(String(reportsRes.status));
    reports = (await reportsRes.json()).slice().sort(byDate);
    testResults = testRes.ok ? (await testRes.json()).slice().sort(byDate) : [];
    return true;
  } catch {
    return false;
  }
}

/* ---------------- Theme, menu ---------------- */

function bindChrome() {
  const root = document.documentElement;
  const toggle = $('theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const labels = { system: 'system', light: 'light', dark: 'dark' };
  const apply = mode => {
    root.dataset.theme = mode;
    root.classList.toggle('dark', mode === 'dark' || (mode === 'system' && media.matches));
    toggle.setAttribute('aria-label', `Colour theme: ${labels[mode]}. Switch theme`);
    toggle.title = `Theme: ${labels[mode]}`;
    if (reports.length) render();
  };
  toggle.addEventListener('click', () => {
    const order = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(root.dataset.theme || 'system') + 1) % order.length];
    try { localStorage.setItem('rfs-theme', next); } catch { /* private mode */ }
    apply(next);
  });
  media.addEventListener('change', () => { if ((root.dataset.theme || 'system') === 'system') apply('system'); });
  apply(root.dataset.theme || 'system');

  const menu = $('menu-toggle');
  const panel = $('mobile-nav');
  const setMenu = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    panel.hidden = !open;
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setMenu(false); menu.focus(); } });
  window.matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
}

/* ---------------- Controls ---------------- */

function bindViews() {
  $('section-tabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const items = [...e.currentTarget.querySelectorAll('[role="tab"]')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0
      : e.key === 'End' ? items.length - 1
        : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
    items[next].click();
  });

  $('test-category').addEventListener('click', e => {
    const btn = e.target.closest('button[data-category]');
    if (!btn) return;
    state.testCategory = btn.dataset.category;
    state.testDate = null;
    commit();
  });
  for (const id of ['test-date', 'dst-date', 'jespen-date']) {
    $(id).addEventListener('change', e => {
      state.testDate = e.target.value;
      commit();
    });
  }
  // Reports
  $('report-kind').addEventListener('click', e => {
    const btn = e.target.closest('button[data-kind]');
    if (!btn || btn.disabled) return;
    state.kind = btn.dataset.kind;
    state.id = latestOf(state.kind)?.id || null;
    commit();
  });
  $('report-select').addEventListener('change', e => { state.id = e.target.value; commit(); });
  $('report-prev').addEventListener('click', () => stepReport(-1));
  $('report-next').addEventListener('click', () => stepReport(1));
  $('report-unit').addEventListener('click', e => {
    const btn = e.target.closest('button[data-unit]');
    if (!btn) return;
    state.unit = btn.dataset.unit;
    commit();
  });
  $('version-copy').addEventListener('click', copyVersion);
  $('pdf-report-select').addEventListener('change', e => {
    state.pdfReportId = e.target.value;
    renderPdfExportControls();
  });
  $('pdf-baseline-select').addEventListener('change', e => {
    state.pdfBaselineId = e.target.value || null;
  });
  $('pdf-operation-select').addEventListener('change', e => {
    state.pdfOperation = e.target.value;
  });
  $('pdf-export-button').addEventListener('click', exportPdf);
  $('pdf-export-close').addEventListener('click', closePdfExport);
  $('pdf-export-print').addEventListener('click', () => window.print());
  window.addEventListener('afterprint', closePdfExport);

  // Compare
  $('compare-a').addEventListener('change', e => { state.a = e.target.value; commit(); });
  $('compare-b').addEventListener('change', e => { state.b = e.target.value; commit(); });
  $('compare-ref').addEventListener('change', e => { state.ref = e.target.value; commit(); });
  $('compare-swap').addEventListener('click', () => { [state.a, state.b] = [state.b, state.a]; commit(); });
  $('compare-metrics').addEventListener('click', e => {
    const btn = e.target.closest('button[data-metric]');
    if (!btn || btn.disabled) return;
    state.metric = btn.dataset.metric;
    commit();
  });

  // Trends
  $('trend-metric').addEventListener('change', e => { state.tMetric = e.target.value; commit(); });
  $('trend-size').addEventListener('change', e => { state.tSize = e.target.value; commit(); });

  // Operation tabs
  [['report-ops', 'report'], ['compare-ops', 'compare'], ['trend-ops', 'trends']].forEach(([id, key]) => {
    $(id).addEventListener('click', e => {
      const btn = e.target.closest('button[data-op]');
      if (!btn || btn.disabled) return;
      state.op[key] = btn.dataset.op;
      commit();
    });
  });

  // Arrow keys move through tabs and segmented controls (roving tabindex).
  document.querySelectorAll('[role="tablist"], [role="radiogroup"]').forEach(group => {
    group.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      const items = [...group.querySelectorAll('button:not(:disabled)')];
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0
        : e.key === 'End' ? items.length - 1
          : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
      items[next].click();
      // The click re-renders the group; focus the button with the same value.
      const sel = items[next].dataset;
      const attr = Object.keys(sel)[0];
      const again = group.querySelector(`button[data-${attr}="${sel[attr]}"]`);
      (again || items[next]).focus();
    });
  });
}

function stepReport(dir) {
  const list = reportsOf(state.kind);
  const i = list.findIndex(r => r.id === state.id);
  const next = list[i + dir];
  if (next) { state.id = next.id; commit(); }
}

/* ---------------- Routing ---------------- */

function applyRoute() {
  const raw = (location.hash || '#report').slice(1);
  let [name, query] = raw.split('?');
  if (name === 'smoke-testing') name = 'tests';
  state.view = Object.hasOwn(VIEW_SECTION, name) ? name : 'report';
  const p = new URLSearchParams(query || '');
  const op = p.get('op');
  if (OPS.includes(op)) state.op[state.view] = op;
  if (state.view === 'tests' || state.view === 'dst' || state.view === 'jespen') {
    if (state.view === 'tests' && ['pf', 'ft'].includes(p.get('category'))) state.testCategory = p.get('category');
    if (p.get('date')) state.testDate = p.get('date');
  } else if (state.view === 'report') {
    const byId = p.get('id') && reports.find(r => r.id === p.get('id'));
    if (byId) { state.kind = byId.kind; state.id = byId.id; }
    else if (KINDS.some(k => k.id === p.get('kind'))) { state.kind = p.get('kind'); state.id = null; }
    if (['mib', 'obj'].includes(p.get('unit'))) state.unit = p.get('unit');
  } else if (state.view === 'compare') {
    if (p.has('a')) state.a = p.get('a');
    if (p.has('b')) state.b = p.get('b');
    if (p.has('ref')) state.ref = p.get('ref');
    if (['throughput', 'objps', 'p50_ms', 'p99_ms'].includes(p.get('metric'))) state.metric = p.get('metric');
  } else if (state.view === 'trends') {
    if (METRICS[p.get('metric')]) state.tMetric = p.get('metric');
    if (p.get('size')) state.tSize = p.get('size');
  }
  render();
}

function writeHash() {
  const p = new URLSearchParams();
  if (state.op[state.view]) p.set('op', state.op[state.view]);
  if (state.view === 'tests') {
    p.set('category', state.testCategory);
    if (state.testDate) p.set('date', state.testDate);
  } else if (state.view === 'dst' || state.view === 'jespen') {
    if (state.testDate) p.set('date', state.testDate);
  } else if (state.view === 'report') {
    if (state.kind) p.set('kind', state.kind);
    if (state.id) p.set('id', state.id);
    if (state.unit !== 'mib') p.set('unit', state.unit);
  } else if (state.view === 'compare') {
    if (state.a) p.set('a', state.a);
    if (state.b) p.set('b', state.b);
    p.set('ref', state.ref || '');
    p.set('metric', state.metric);
  } else if (state.view === 'trends') {
    p.set('metric', state.tMetric);
    if (state.tSize) p.set('size', state.tSize);
  }
  const next = `#${state.view}?${p}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

function commit() {
  render();
  writeHash();
}

function render() {
  const section = VIEW_SECTION[state.view];
  document.querySelectorAll('[data-section]').forEach(a => {
    if (a.dataset.section === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  renderSectionTabs(section);
  document.querySelectorAll('.view').forEach(el => { el.hidden = el.id !== `view-${state.view}`; });
  const names = {
    report: 'Reports',
    compare: 'Compare',
    trends: 'Trends',
    tests: 'Smoke-testing',
    dst: 'DST',
    jespen: 'Jespen',
    chaos: 'Chaos',
    security: 'Security',
  };
  document.title = `${names[state.view]} · RustFS performance`;
  if (state.view === 'report') renderReport();
  else if (state.view === 'compare') renderCompare();
  else if (state.view === 'tests') renderTestResults('test');
  else if (state.view === 'dst' || state.view === 'jespen') renderTestResults(state.view);
  else if (state.view === 'trends') renderTrends();
  else renderPlaceholderPage(state.view);
}

function renderSectionTabs(section) {
  const nav = $('section-tabs');
  const pages = SECTION_PAGES[section];
  nav.closest('.section-nav-wrap').hidden = pages.length === 0;
  nav.setAttribute('aria-label', section === 'performance' ? 'Performance pages' : 'Function pages');
  if (nav.dataset.section !== section) {
    nav.innerHTML = pages.map(page => `
      <a class="tab" role="tab" href="#${page.hash || page.route}" data-route="${page.route}">${page.label}</a>
    `).join('');
    nav.dataset.section = section;
  }
  nav.querySelectorAll('[role="tab"]').forEach(tab => {
    const selected = tab.dataset.route === state.view;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
}

function renderPlaceholderPage(view) {
  const pages = {
    chaos: { title: 'Chaos', emptyId: 'chaos-empty', text: 'No Chaos results are published on this site yet.' },
    security: {
      title: 'Security',
      emptyId: 'security-empty',
      text: 'No security results are published on this site yet.',
      href: REPO,
      action: 'Open source repository',
    },
  };
  const page = pages[view];
  $(page.emptyId).innerHTML = emptyState({
    title: `${page.title} results are not available`,
    text: page.text,
    href: page.href || '#smoke-testing',
    action: page.action || 'Open Smoke-testing',
  });
}

/* ---------------- Data helpers ---------------- */

function byDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1; }
function reportsOf(kind) { return reports.filter(r => r.kind === kind); }
function latestOf(kind) { const list = reportsOf(kind); return list[list.length - 1]; }
function nightlies() { return reports.filter(r => r.kind === 'nightly' && isDate(r.date)); }
function calendar(from, to) {
  const out = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end && out.length < 3660; t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}
function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }
function rowsOf(report, op) { return (report && report[op]) || []; }
function rowAt(report, op, size) { return rowsOf(report, op).find(r => r.size === size) || null; }
function val(row, metricId) {
  if (!row) return null;
  const v = row[METRICS[metricId].key];
  return v == null ? null : v;
}
function valueAt(report, op, size, metricId) { return val(rowAt(report, op, size), metricId); }
function kindLabel(kind, long) { const k = KINDS.find(x => x.id === kind); return k ? (long ? k.long : k.label) : kind; }

const TEST_LANE_EYEBROW = {
  pf: 'Performance lane',
  ft: 'Functional lane',
  dst: 'DST lane',
  jespen: 'Jespen lane',
};

function renderTestResults(prefix) {
  const fixed = prefix === 'dst' || prefix === 'jespen';
  const category = fixed ? prefix : (state.testCategory === 'ft' ? 'ft' : 'pf');
  const reportsForCategory = testResults
    .filter(report => report.category === category)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const node = id => $(`${prefix}-${id}`);

  if (!fixed) {
    document.querySelectorAll('#test-category button[data-category]').forEach(button => {
      const selected = button.dataset.category === category;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
  }
  node('path').textContent = `reports/${category}`;

  const dateSelect = node('date');
  dateSelect.innerHTML = reportsForCategory.length
    ? reportsForCategory.map(report => `<option value="${esc(report.date)}">${esc(report.date)}</option>`).join('')
    : '<option value="">No reports</option>';
  if (!state.testDate || !reportsForCategory.some(report => report.date === state.testDate)) {
    state.testDate = reportsForCategory[0]?.date || null;
  }
  if (state.testDate) dateSelect.value = state.testDate;

  const report = reportsForCategory.find(item => item.date === state.testDate);
  if (!report) {
    node('eyebrow').textContent = 'No daily report';
    node('lede').textContent = 'No published report is available for this lane.';
    node('tiles').innerHTML = '';
    node('suite-table').innerHTML = '<p class="empty-line">No suite reports have been published.</p>';
    node('case-table').innerHTML = '<p class="empty-line">No case results have been published.</p>';
    return;
  }

  const sections = report.sections || [];
  const pass = sections.filter(section => section.result === 'PASS').length;
  const fail = sections.filter(section => section.result === 'FAIL').length;
  const caseRows = sections.flatMap(section => (section.cases || []).map(item => ({ ...item, suite: section.suite })));
  const caseCounts = sections.reduce((counts, section) => {
    const source = section.cases?.length
      ? section.cases.reduce((items, item) => {
        items[item.status] = (items[item.status] || 0) + 1;
        return items;
      }, {})
      : section.case_counts || {};
    for (const [status, count] of Object.entries(source)) {
      counts[status] = (counts[status] || 0) + count;
    }
    return counts;
  }, {});
  const caseCount = sections.reduce((count, section) => (
    count + (section.cases?.length || section.case_count || 0)
  ), 0);
  const casePass = caseCounts.PASS || 0;
  const caseFail = caseCounts.FAIL || 0;
  node('eyebrow').textContent = TEST_LANE_EYEBROW[category];
  node('lede').textContent = `${sections.length} suite runs · ${caseCount} case rows`;
  node('tiles').innerHTML = [
    ['Suite pass', pass],
    ['Suite fail', fail],
    ['Case pass', casePass],
    ['Case fail', caseFail],
  ].map(([label, value]) => `
    <article class="tile">
      <p class="tile-label"><span>${esc(label)}</span></p>
      <p class="tile-value"><b>${value}</b></p>
    </article>
  `).join('');

  node('suite-table').innerHTML = `
    <table>
      <thead><tr><th>Suite</th><th>Result</th><th>Trigger</th><th>Commit</th><th>Run ID</th><th>Attempt</th><th>Run</th></tr></thead>
      <tbody>${sections.length ? sections.map(section => `
        <tr>
          <td>${esc(section.suite)}</td>
          <td><span class="test-status test-status-${esc(section.result.toLowerCase())}">${esc(section.result)}</span></td>
          <td>${esc(section.trigger)}</td>
          <td class="num">${esc(section.commit === 'unknown' ? '—' : section.commit.slice(0, 12))}</td>
          <td class="num">${esc(section.run_id || '—')}</td>
          <td class="num">${esc(section.attempt || '—')}</td>
          <td>${safeExternalHref(section.run_url) ? `<a href="${esc(safeExternalHref(section.run_url))}">${esc(section.run_label || 'View run')}</a>` : '—'}</td>
        </tr>
      `).join('') : '<tr><td colspan="7">No suite results recorded.</td></tr>'}</tbody>
    </table>
  `;
  node('case-table').innerHTML = `
    <table>
      <thead><tr><th>Suite</th><th>Case</th><th>Name</th><th>Result</th></tr></thead>
      <tbody>${caseRows.length ? caseRows.map(item => `
        <tr>
          <td>${esc(item.suite)}</td>
          <td>${esc(item.case)}</td>
          <td>${esc(item.name)}</td>
          <td><span class="test-status test-status-${esc(item.status.toLowerCase())}">${esc(item.status)}</span></td>
        </tr>
      `).join('') : '<tr><td colspan="4">No case-level results recorded.</td></tr>'}</tbody>
    </table>
  `;
}

function sizeBytes(label) {
  const m = String(label).match(/(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB)/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const mul = { kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 }[m[2].toLowerCase()];
  return parseFloat(m[1]) * mul;
}
function sizeCompare(a, b) { return sizeBytes(a) - sizeBytes(b); }
function unionSizes(...lists) {
  const set = new Set();
  lists.forEach(rows => rows.forEach(r => set.add(r.size)));
  return [...set].sort(sizeCompare);
}
/* "1MiB" → "1 MiB": a space before units. */
function sizeText(s) { return String(s).replace(/^(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB)/i, '$1 $2'); }

/* Prefer 1 MiB as the headline size; otherwise the middle size that has data. */
function headlineSize(sizes) {
  if (sizes.includes('1MiB')) return '1MiB';
  return sizes[Math.floor((sizes.length - 1) / 2)] || null;
}

function columnHead(letter, report) {
  const stamp = shortLabel(report);
  return stamp ? `${letter} <span class="u">(${esc(stamp)})</span>` : letter;
}
function sourceUrl(r) { return `${REPO}/blob/main/reports/${encodeURIComponent(r.id)}.md`; }
function safeGithub(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'github.com' ? u.href : null;
  } catch {
    return null;
  }
}

/* ---------------- Formatting ---------------- */

function pct(from, to) {
  if (from == null || to == null || from === 0) return null;
  return ((to - from) / from) * 100;
}
function safeRatio(numerator, denominator) {
  if (numerator == null || denominator == null || denominator === 0) return null;
  const value = numerator / denominator;
  return Number.isFinite(value) ? value : null;
}
function fmt(v, digits) {
  if (v == null || Number.isNaN(v)) return '—';
  return Number(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
/* Precision that scales with magnitude, for headline numbers. */
function fmtAuto(v) {
  if (v == null || Number.isNaN(v)) return '—';
  const a = Math.abs(v);
  return fmt(v, a >= 1000 ? 0 : a >= 10 ? 1 : 2);
}
function fmtTick(v) {
  const a = Math.abs(v);
  if (a >= 1e6) return `${fmt(v / 1e6, a % 1e6 ? 1 : 0)}M`;
  if (a >= 1e4) return `${fmt(v / 1e3, 0)}k`;
  return Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
}
/* Bar labels: at most four significant characters (8.88, 34.7, 127, 3.2k, 14k). */
function fmtCompact(v) {
  if (v == null) return '';
  const a = Math.abs(v);
  if (a >= 1e6) return `${fmt(v / 1e6, a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `${fmt(v / 1e3, a >= 1e4 ? 0 : 1)}k`;
  if (a >= 100) return fmt(v, 0);
  if (a >= 10) return fmt(v, 1);
  return fmt(v, 2);
}
function fmtCell(v, digits) { return v == null ? '<span class="dim">—</span>' : esc(fmt(v, digits)); }
function deltaInfo(d, higher) {
  if (d == null) return { cls: 'flat', text: '—', word: null };
  const cls = Math.abs(d) <= 1 ? 'flat' : (d > 0) === higher ? 'up' : 'down';
  const arrow = Math.abs(d) <= 1 ? '' : d > 0 ? '↑ ' : '↓ ';
  const text = `${arrow}${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmt(Math.abs(d), 1)}%`;
  const word = cls === 'flat' ? 'unchanged' : cls === 'up' ? 'better' : 'worse';
  return { cls, text, word };
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
/* Headline text: escape, then keep dates and "1 MiB"-style sizes on one line. */
function headline(text) {
  return esc(text).replace(/(?<![\w.])(\d{4}-\d{2}-\d{2}|\d+(?:\.\d+)? (?:KiB|MiB|GiB)(?:\/s)?)/g, '<span class="nowrap">$1</span>');
}
/* Mono labels are uppercase, but units keep their exact case (KiB, MiB/s, obj/s, ms, 5m). */
function lbl(text) {
  return esc(text).replace(/(\d+(?:\.\d+)?\s?(?:KiB|MiB|GiB|m|s|ms)\b|MiB\/s|obj\/s|\bms\b)/g, '<span class="u">$1</span>');
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function safeExternalHref(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/* ---------------- Shared UI builders ---------------- */

function renderOpTabs(id, key, counts) {
  const current = state.op[key];
  $(id).innerHTML = OPS.map(op => {
    const n = counts[op] || 0;
    const on = op === current;
    return `<button type="button" class="tab" role="tab" data-op="${op}" aria-selected="${on}" tabindex="${on ? 0 : -1}"${n ? '' : ' disabled'}>${op.toUpperCase()}<span class="count" aria-label="${n} object sizes">${n}</span></button>`;
  }).join('');
}

/* If the selected operation has no rows, fall back to the first one that does. */
function ensureOp(key, counts) {
  if (!counts[state.op[key]]) {
    const first = OPS.find(op => counts[op]);
    if (first) state.op[key] = first;
  }
}

function setRadios(groupId, attr, value) {
  $(groupId).querySelectorAll(`button[data-${attr}]`).forEach(btn => {
    const on = btn.dataset[attr] === value;
    btn.setAttribute('aria-checked', String(on));
    btn.tabIndex = on ? 0 : -1;
  });
}

function tile({ label, value, unit, foot, key, missing }) {
  return `<div class="tile${missing ? ' is-missing' : ''}">
    <p class="tile-label">${key ? `<i class="key" style="background:${key}" aria-hidden="true"></i>` : ''}<span>${lbl(label)}</span></p>
    <p class="tile-value"><b>${value}</b>${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</p>
    ${foot ? `<p class="tile-foot">${foot}</p>` : ''}
  </div>`;
}

function emptyState({ title, text, href, action }) {
  const cells = [];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 8; x++) cells.push(`<rect x="${x * 13 + 0.5}" y="${y * 13 + 0.5}" width="10" height="10"/>`);
  }
  return `<div class="empty">
    <svg viewBox="0 0 102 37" width="102" height="37" aria-hidden="true">${cells.join('')}</svg>
    <h2>${esc(title)}</h2>
    <p>${text}</p>
    ${href ? `<a class="btn btn-primary" href="${href}">${esc(action)}</a>` : ''}
  </div>`;
}

function sourceLine(rs) {
  const parts = [];
  const list = rs.filter(Boolean);
  const one = list.length === 1 ? list[0] : null;
  if (one) {
    const tool = one.tool ? one.tool.split(/[ ,(]/)[0] + (/v\d/.test(one.tool) ? ` ${(one.tool.match(/v[\d.]+/) || [''])[0]}` : '') : 'warp';
    parts.push(esc(tool));
    if (one.config?.concurrency) parts.push(`concurrency ${one.config.concurrency}`);
    if (one.config?.duration) parts.push(esc(one.config.duration));
    if (isDate(one.date)) parts.push(`<span class="nowrap">${one.date}</span>`);
  }
  parts.push(list.map(r => `<a href="${sourceUrl(r)}">reports/${esc(r.id)}.md</a>`).join(', '));
  return `Source · ${parts.join(' · ')}`;
}

/* ---------------- Chart setup ---------------- */

function theme() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => cs.getPropertyValue(n).trim();
  const dark = document.documentElement.classList.contains('dark');
  return {
    dark,
    text: v('--muted'),
    strongText: v('--subtle'),
    grid: v('--border'),
    axis: v('--strong'),
    card: v('--card'),
    brand: '#0062FF',
    // Identity colours: RustFS is Signal Blue. A MinIO report on its own page is Teal.
    // The Compare reference series is danger red, and a second RustFS run is a strong neutral ("before").
    minio: '#00AEAE',
    ref: v('--ref') || (dark ? '#FF6B78' : '#C51B32'),
    neutralA: dark ? '#9AA0AC' : '#424853',
    // Percentile tones: P50 (dashed), P90, P99, in the report's own hue.
    blueTones: dark ? ['#5C99FF', '#0062FF', '#C3DBFE'] : ['#5C99FF', '#0062FF', '#062F8C'],
    tealTones: ['#00AEAE66', '#00AEAE99', '#00AEAE'],
    tooltipBg: dark ? '#1E232B' : '#0B0E14',
    tooltipBorder: dark ? '#2B313A' : '#0B0E14',
  };
}

/* Value above every bar, in the same digits as the table. Horizontal when the
   labels clear each other; otherwise turned upright so a narrow chart still
   shows each number without stacking them on top of one another. */
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart, _args, opts) {
    if (!opts || !opts.display) return;
    const digits = opts.digits ?? 2;
    const marks = [];
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden) return;
      meta.data.forEach((bar, i) => {
        const v = ds.data[i];
        if (v == null || Number.isNaN(v)) return;
        marks.push({ text: opts.full ? fmt(v, digits) : fmtCompact(v), x: bar.x, y: bar.y });
      });
    });
    if (!marks.length) return;
    const { ctx } = chart;
    const gaps = marks.map(m => m.x).sort((a, b) => a - b);
    let minGap = Infinity;
    for (let i = 1; i < gaps.length; i++) minGap = Math.min(minGap, gaps[i] - gaps[i - 1]);
    ctx.save();
    ctx.fillStyle = opts.color;
    let fontSize = chart.width < 720 ? 10 : 11;
    if (Number.isFinite(minGap) && minGap < fontSize + 2) fontSize = Math.max(8, Math.floor(minGap - 2));
    ctx.font = `500 ${fontSize}px ${FONT_MONO}`;
    const boxes = marks.map(m => ({ ...m, tw: ctx.measureText(m.text).width }));
    boxes.sort((a, b) => a.x - b.x);
    let overlap = false;
    for (let i = 0; i < boxes.length; i++) {
      const half = boxes[i].tw / 2 + 2;
      if (boxes[i].x - half < chart.chartArea.left) overlap = true;
      if (i && boxes[i].x - half < boxes[i - 1].x + boxes[i - 1].tw / 2) overlap = true;
    }
    if (!overlap) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      boxes.forEach(m => ctx.fillText(m.text, m.x, m.y - 3));
    } else {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      boxes.forEach(m => {
        ctx.save();
        ctx.translate(m.x, m.y - 4);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(m.text, 0, 0);
        ctx.restore();
      });
    }
    ctx.restore();
  },
};

function makeChart(id, config) {
  if (charts[id]) charts[id].destroy();
  const canvas = $(id);
  charts[id] = new Chart(canvas, config);
  return charts[id];
}

/* Give grouped bars enough width that upright value labels do not collide.
   The frame scrolls when the plot is wider than the page. */
function sizePlot(canvasId, categories, seriesCount) {
  const plot = $(canvasId)?.parentElement;
  if (!plot || !plot.classList.contains('chart-plot')) return;
  const need = 80 + categories * Math.max(seriesCount, 1) * 24;
  plot.style.minWidth = `${need}px`;
}

function chartOptions({ unit, labels = false, xDates = false, digits = 2, full = false }) {
  const t = theme();
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduceMotion.matches ? false : { duration: 420, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: labels ? (full ? 64 : 18) : 6, right: 8 } },
    plugins: {
      legend: { display: false },
      valueLabels: { display: labels, color: t.strongText, digits, full },
      tooltip: {
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        borderWidth: 1,
        cornerRadius: 0,
        padding: { x: 12, y: 10 },
        caretSize: 0,
        titleColor: '#F4F6F9',
        bodyColor: '#C4C9D2',
        titleFont: { family: FONT_MONO, size: 11, weight: '500' },
        bodyFont: { family: FONT_MONO, size: 12 },
        titleMarginBottom: 8,
        bodySpacing: 6,
        usePointStyle: true,
        boxWidth: 8,
        boxHeight: 8,
        boxPadding: 6,
        callbacks: {
          title: items => (items.length ? (xDates ? items[0].label : sizeText(items[0].label)) : ''),
          label: c => ` ${c.dataset.label}  ${c.parsed.y == null ? '—' : fmt(c.parsed.y, digits)} ${unit}`,
          labelPointStyle: () => ({ pointStyle: 'rect', rotation: 0 }),
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: t.axis },
        ticks: {
          color: t.text,
          font: { family: FONT_MONO, size: 11 },
          maxRotation: 0,
          autoSkip: true,
          autoSkipPadding: 12,
          callback(value) { const l = this.getLabelForValue(value); return xDates ? l.slice(5) : sizeText(l); },
        },
      },
      y: {
        beginAtZero: true,
        grace: labels ? '6%' : 0,
        grid: { color: t.grid, drawTicks: false },
        border: { display: false },
        title: { display: true, text: unit, color: t.text, font: { family: FONT_MONO, size: 11 }, padding: { bottom: 8 } },
        ticks: { color: t.text, font: { family: FONT_MONO, size: 11 }, padding: 8, maxTicksLimit: 6, callback: v => fmtTick(v) },
      },
    },
  };
}

function lineSet(label, data, color, { dashed = false, emphasizeLast = false } = {}) {
  const n = data.length;
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: color,
    borderWidth: 2,
    borderDash: dashed ? [5, 4] : [],
    pointStyle: 'rect',
    pointRadius: emphasizeLast ? data.map((_, i) => (i === n - 1 ? 5 : n > 40 ? 0 : 3)) : 3,
    pointHoverRadius: 5,
    pointBorderWidth: 0,
    tension: 0,
    spanGaps: false,
    fill: false,
  };
}
function barSet(label, data, color) {
  return {
    label, data,
    backgroundColor: color,
    hoverBackgroundColor: color,
    borderWidth: 0,
    borderRadius: 0,
    categoryPercentage: 0.72,
    barPercentage: 0.9,
  };
}

function legendHtml(items) {
  return items.map(i => `<li><i class="${i.dashed ? 'dash' : ''}" style="${i.dashed ? `border-color:${i.color}` : `background:${i.color}`}" aria-hidden="true"></i>${esc(i.label)}</li>`).join('');
}

/* ---------------- Reports view ---------------- */

function renderReport() {
  if (!state.kind || !reportsOf(state.kind).length) {
    state.kind = (KINDS.find(k => reportsOf(k.id).length) || KINDS[0]).id;
  }
  const list = reportsOf(state.kind);
  let report = list.find(r => r.id === state.id);
  if (!report) report = list[list.length - 1];
  state.id = report ? report.id : null;

  // Set control with counts.
  $('report-kind').innerHTML = KINDS.map(k => {
    const n = reportsOf(k.id).length;
    const on = k.id === state.kind;
    return `<button type="button" role="radio" data-kind="${k.id}" aria-checked="${on}" tabindex="${on ? 0 : -1}"${n ? '' : ' disabled'}>${k.label}<span class="count">${n}</span></button>`;
  }).join('');

  // Every report select uses the short label: a date, a release name, or MinIO Baseline.
  const sel = $('report-select');
  const newest = list.slice().reverse();
  const pickerLabel = shortLabel;
  if (state.kind === 'nightly') {
    const months = [...new Set(newest.map(r => r.date.slice(0, 7)))];
    sel.innerHTML = months.map(m => `<optgroup label="${esc(m)}">${newest.filter(r => r.date.startsWith(m)).map(r => `<option value="${esc(r.id)}">${esc(pickerLabel(r))}</option>`).join('')}</optgroup>`).join('');
  } else {
    sel.innerHTML = newest.map(r => `<option value="${esc(r.id)}">${esc(pickerLabel(r))}</option>`).join('');
  }
  sel.disabled = list.length < 2;
  if (report) sel.value = report.id;
  const idx = list.indexOf(report);
  $('report-prev').disabled = idx <= 0;
  $('report-next').disabled = idx < 0 || idx >= list.length - 1;

  if (!report) return;
  renderPdfExportControls();
  const counts = { get: report.get.length, put: report.put.length, mixed: report.mixed.length };
  ensureOp('report', counts);
  const op = state.op.report;
  const OP = op.toUpperCase();
  const rows = rowsOf(report, op);
  const minio = report.kind === 'minio';

  // Head
  const path = $('report-path');
  path.innerHTML = `<a href="${sourceUrl(report)}">reports/${esc(report.id)}.md</a>`;
  $('report-eyebrow').textContent = `Report · ${kindLabel(report.kind, true)}`;
  $('report-title').innerHTML = headline(shortLabel(report));
  document.title = `${shortLabel(report)} · Reports · RustFS performance`;
  const run = safeGithub(report.run_url);
  const chips = [
    `<span class="chip"><i class="mark${minio ? ' mark-minio' : ''}" aria-hidden="true"></i>${esc(kindLabel(report.kind, true))}</span>`,
    isDate(report.date) ? `<span class="chip">${report.date}</span>` : '',
    report.config?.concurrency ? `<span class="chip">Concurrency ${report.config.concurrency}</span>` : '',
    report.config?.duration ? `<span class="chip">${lbl(report.config.duration)} per round</span>` : '',
    run ? `<a class="chip chip-link" href="${esc(run)}">Workflow run<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h10v10M18 6L6 18"/></svg></a>` : '',
  ];
  $('report-chips').innerHTML = chips.join('');
  $('report-lede').textContent = report.software ? `Software under test: ${report.software}.` : (report.note || '');

  renderOpTabs('report-ops', 'report', counts);
  $('report-tiles').innerHTML = reportTiles(rows, op, minio ? theme().minio : theme().brand);

  // Throughput / object-rate chart
  setRadios('report-unit', 'unit', state.unit);
  const mId = state.unit === 'obj' ? 'objps' : 'throughput';
  const m = METRICS[mId];
  const t = theme();
  const color = minio ? t.minio : t.brand;
  const tpTitle = rangeFinding(rows, mId, `${OP} ${m.name}`);
  $('throughput-eyebrow').innerHTML = lbl(`${m.name} · ${m.unit}`);
  $('throughput-title').innerHTML = headline(tpTitle);
  $('throughput-source').innerHTML = sourceLine([report]);
  const tp = makeChart('throughput-chart', {
    type: 'bar',
    data: { labels: rows.map(r => r.size), datasets: [barSet(m.short, rows.map(r => val(r, mId)), color)] },
    options: chartOptions({ unit: m.unit, labels: true, digits: m.digits }),
    plugins: [valueLabels],
  });
  tp.canvas.setAttribute('aria-label', `${tpTitle}. Values are listed in the table below.`);

  // Latency chart
  const tones = minio ? t.tealTones : t.blueTones;
  const specs = op === 'mixed'
    ? [{ id: 'get_avg_ms', label: 'GET avg', color: tones[1] }, { id: 'put_avg_ms', label: 'PUT avg', color: tones[2] }]
    : [
      { id: 'p50_ms', label: 'P50', color: tones[0], dashed: true },
      { id: 'p90_ms', label: 'P90', color: tones[1] },
      { id: 'p99_ms', label: 'P99', color: tones[2] },
    ];
  const focus = op === 'mixed' ? 'put_avg_ms' : 'p99_ms';
  const latTitle = rangeFinding(rows, focus, `${op === 'mixed' ? 'MIXED' : OP} ${METRICS[focus].name}`);
  $('latency-eyebrow').innerHTML = lbl(op === 'mixed' ? 'Latency · average · ms' : 'Latency · percentiles · ms');
  $('latency-title').innerHTML = headline(latTitle);
  $('latency-legend').innerHTML = legendHtml(specs);
  $('latency-source').innerHTML = sourceLine([report]);
  const lat = makeChart('latency-chart', {
    type: 'line',
    data: { labels: rows.map(r => r.size), datasets: specs.map(s => lineSet(s.label, rows.map(r => val(r, s.id)), s.color, { dashed: s.dashed })) },
    options: chartOptions({ unit: 'ms', digits: 1 }),
  });
  lat.canvas.setAttribute('aria-label', `${latTitle}. Values are listed in the table below.`);

  $('report-table').innerHTML = reportTable(rows, op);
  renderSetup(report);
  renderVersion(report);
}

/* "GET throughput rises from 8.88 MiB/s at 1 KiB to 1,234 MiB/s at 64 MiB" */
function rangeFinding(rows, metricId, subject) {
  const m = METRICS[metricId];
  const pts = rows.map(r => ({ size: r.size, v: val(r, metricId) })).filter(p => p.v != null);
  if (!pts.length) return `${subject}: not recorded for this run`;
  if (pts.length === 1) return `${subject} is ${fmtAuto(pts[0].v)} ${m.unit} at ${sizeText(pts[0].size)}`;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const verb = b.v > a.v ? 'rises' : b.v < a.v ? 'falls' : 'holds';
  return `${subject} ${verb} from ${fmtAuto(a.v)} ${m.unit} at ${sizeText(a.size)} to ${fmtAuto(b.v)} ${m.unit} at ${sizeText(b.size)}`;
}

function reportTiles(rows, op, key) {
  if (!rows.length) return '';
  const OP = op.toUpperCase();
  const withTp = rows.filter(r => r.throughput_mib != null);
  const withObj = rows.filter(r => r.obj_per_sec != null);
  const small = withObj[0];
  const large = withTp[withTp.length - 1];
  const midSize = headlineSize(rows.map(r => r.size));
  const mid = rows.find(r => r.size === midSize);
  const sep = '<span class="sep">·</span>';
  const out = [];
  out.push(tile({
    key,
    label: `${OP} · obj/s · ${sizeText(small?.size || '—')}`,
    value: fmtAuto(small?.obj_per_sec), unit: 'obj/s', missing: !small,
    foot: small ? `${fmtAuto(small.throughput_mib)} MiB/s` : 'Not recorded',
  }));
  out.push(tile({
    key,
    label: `${OP} · Throughput · ${sizeText(midSize || '—')}`,
    value: fmtAuto(mid?.throughput_mib), unit: 'MiB/s', missing: mid?.throughput_mib == null,
    foot: mid ? `${fmtAuto(mid.obj_per_sec)} obj/s` : 'Not recorded',
  }));
  if (op === 'mixed') {
    out.push(tile({
    key,
      label: `MIXED · GET avg · ${sizeText(midSize || '—')}`,
      value: fmtAuto(mid?.get_avg_ms), unit: 'ms', missing: mid?.get_avg_ms == null,
      foot: 'Average GET latency inside the mix',
    }));
    out.push(tile({
    key,
      label: `MIXED · PUT avg · ${sizeText(midSize || '—')}`,
      value: fmtAuto(mid?.put_avg_ms), unit: 'ms', missing: mid?.put_avg_ms == null,
      foot: 'Average PUT latency inside the mix',
    }));
  } else {
    out.push(tile({
    key,
      label: `${OP} · Throughput · ${sizeText(large?.size || '—')}`,
      value: fmtAuto(large?.throughput_mib), unit: 'MiB/s', missing: !large,
      foot: large ? `${fmtAuto(large.obj_per_sec)} obj/s` : 'Not recorded',
    }));
    out.push(tile({
    key,
      label: `${OP} · P99 latency · ${sizeText(midSize || '—')}`,
      value: fmtAuto(mid?.p99_ms), unit: 'ms', missing: mid?.p99_ms == null,
      foot: mid ? `P50 ${fmt(mid.p50_ms, 1)} ms${sep}P90 ${fmt(mid.p90_ms, 1)} ms` : 'Not recorded',
    }));
  }
  return out.join('');
}

function reportTable(rows, op) {
  if (!rows.length) return '<p class="table-empty">No rows recorded for this operation.</p>';
  const h = (label, unit) => `<th class="num" scope="col">${label}<span class="sub">${unit}</span></th>`;
  if (op === 'mixed') {
    return `<table><thead><tr><th scope="col">Object size</th>${h('Throughput', 'MiB/s')}${h('Objects', 'obj/s')}${h('GET avg', 'ms')}${h('PUT avg', 'ms')}</tr></thead><tbody>${
      rows.map(r => `<tr><td class="size">${esc(sizeText(r.size))}</td><td class="num">${fmtCell(r.throughput_mib, 2)}</td><td class="num">${fmtCell(r.obj_per_sec, 2)}</td><td class="num">${fmtCell(r.get_avg_ms, 1)}</td><td class="num">${fmtCell(r.put_avg_ms, 1)}</td></tr>`).join('')
    }</tbody></table>`;
  }
  return `<table><thead><tr><th scope="col">Object size</th>${h('Throughput', 'MiB/s')}${h('Objects', 'obj/s')}${h('Avg', 'ms')}${h('P50', 'ms')}${h('P90', 'ms')}${h('P99', 'ms')}${h('TTFB avg', 'ms')}${h('TTFB P99', 'ms')}${h('TTFB worst', 'ms')}</tr></thead><tbody>${
    rows.map(r => `<tr><td class="size">${esc(sizeText(r.size))}</td><td class="num">${fmtCell(r.throughput_mib, 2)}</td><td class="num">${fmtCell(r.obj_per_sec, 2)}</td><td class="num">${fmtCell(r.avg_ms, 1)}</td><td class="num">${fmtCell(r.p50_ms, 1)}</td><td class="num">${fmtCell(r.p90_ms, 1)}</td><td class="num">${fmtCell(r.p99_ms, 1)}</td><td class="num">${fmtCell(r.ttfb_avg_ms, 1)}</td><td class="num">${fmtCell(r.ttfb_p99_ms, 1)}</td><td class="num">${fmtCell(r.ttfb_worst_ms, 1)}</td></tr>`).join('')
  }</tbody></table>`;
}

function renderSetup(report) {
  const item = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const run = safeGithub(report.run_url);
  const runHtml = run ? `<a href="${esc(run)}">${esc(run.replace('https://github.com/', ''))}</a>` : '<span class="dim">Not recorded</span>';
  const src = `<a href="${sourceUrl(report)}">reports/${esc(report.id)}.md</a>`;
  const conc = report.config?.concurrency;
  const dur = report.config?.duration;
  let html;
  if (report.environment) {
    $('setup-note').textContent = 'As recorded in the report.';
    html = [
      item('Date', esc(isDate(report.date) ? report.date : '—')),
      item('Concurrency', conc ? String(conc) : '<span class="dim">Not recorded</span>'),
      dur ? item('Duration per round', esc(dur)) : '',
      item('Source', src, dur ? '' : 'wide'),
      report.software ? item('Software under test', esc(report.software), 'wide') : '',
      item('Benchmark tool', esc(report.tool || 'warp'), 'wide'),
      report.method ? item('Method', esc(report.method), 'full') : '',
      item('Environment', esc(report.environment), 'full'),
      run ? item('Workflow run', runHtml, 'full') : '',
    ];
  } else {
    $('setup-note').textContent = 'This report does not record its own environment. The values below are the standard nightly setup; concurrency and duration come from the report when it states them.';
    html = [
      item('Topology', STANDARD_SETUP.topology),
      item('Disk', STANDARD_SETUP.disk),
      item('Node', STANDARD_SETUP.node),
      item('EC configuration', STANDARD_SETUP.ec),
      item('Method', esc(report.method || STANDARD_SETUP.method)),
      item('Tool', esc(report.tool || STANDARD_SETUP.tool)),
      item('Concurrency', String(conc || STANDARD_SETUP.concurrency)),
      item('Duration per round', esc(dur || STANDARD_SETUP.duration)),
      item('Date', esc(isDate(report.date) ? report.date : '—')),
      item('Source', src),
      item('Workflow run', runHtml, 'wide'),
    ];
  }
  $('report-setup').innerHTML = html.join('');
}

function renderVersion(report) {
  const wrap = $('report-version-wrap');
  const missing = $('version-missing');
  if (!report.version) {
    wrap.hidden = true;
    missing.hidden = false;
    return;
  }
  wrap.hidden = false;
  missing.hidden = true;
  const lines = report.version.split('\n');
  const firstCmd = lines.find(l => l.startsWith('$ '));
  $('report-version-name').textContent = firstCmd ? firstCmd.slice(2) : (report.kind === 'minio' ? 'minio --version' : 'rustfs --version');
  $('report-version').innerHTML = lines.map(l => (l.startsWith('$ ')
    ? `<span class="prompt">$ </span><span class="cmd">${esc(l.slice(2))}</span>`
    : `<span class="out">${esc(l)}</span>`)).join('\n');
  const btn = $('version-copy');
  btn.dataset.copied = 'false';
  btn.querySelector('.code-copy-label').textContent = 'Copy';
}

function renderPdfExportControls() {
  const reportIds = new Set(reports.map(report => report.id));
  if (!reportIds.has(state.pdfReportId)) state.pdfReportId = state.id;
  const report = reports.find(item => item.id === state.pdfReportId);
  if (!report) return;

  if (!reportIds.has(state.pdfBaselineId) || state.pdfBaselineId === report.id) {
    const minio = reportsOf('minio').find(item => item.id !== report.id);
    const other = reports.slice().reverse().find(item => item.id !== report.id);
    state.pdfBaselineId = (minio || other)?.id || null;
  }
  if (!state.pdfOperation || !rowsOf(report, state.pdfOperation).length) {
    state.pdfOperation = rowsOf(report, state.op.report).length
      ? state.op.report
      : OPS.find(op => rowsOf(report, op).length) || 'get';
  }

  $('pdf-report-select').innerHTML = compareOptions(false);
  $('pdf-baseline-select').innerHTML = compareOptions(true);
  $('pdf-report-select').value = report.id;
  $('pdf-baseline-select').value = state.pdfBaselineId || '';
  $('pdf-baseline-select').querySelectorAll('option').forEach(option => {
    option.disabled = option.value === report.id;
  });
  $('pdf-operation-select').value = state.pdfOperation;
  $('pdf-operation-select').querySelectorAll('option').forEach(option => {
    option.disabled = !rowsOf(report, option.value).length;
  });
}

function pdfSetup(report) {
  const item = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const node = report.environment || [STANDARD_SETUP.topology, STANDARD_SETUP.node, STANDARD_SETUP.disk].join(' · ');
  const concurrency = report.config?.concurrency ?? STANDARD_SETUP.concurrency;
  const tool = (report.tool || STANDARD_SETUP.tool).split(',')[0].trim();
  const methods = OPS.filter(op => rowsOf(report, op).length).map(op => op.toUpperCase()).join(' / ') || 'Not recorded';
  const fields = [
    item('Node configuration', esc(node), 'full'),
    item('Benchmark tool', esc(tool)),
    item('Concurrency', esc(concurrency)),
    item('Test methods', esc(methods), 'full'),
  ];
  return `<dl class="spec pdf-spec">${fields.join('')}</dl>`;
}

function pdfVersion(report, label) {
  return `<section class="pdf-section">
    <h3>${esc(label)} · ${esc(shortLabel(report))}</h3>
    ${report.version
      ? `<pre class="pdf-version">${esc(report.version)}</pre>`
      : '<p class="empty-line">Version information was not recorded for this report.</p>'}
  </section>`;
}

async function exportPdf() {
  const report = reports.find(item => item.id === state.pdfReportId);
  if (!report) return;
  const baseline = reports.find(item => item.id === state.pdfBaselineId) || null;
  const op = state.pdfOperation;
  const series = [report, baseline].filter(Boolean);
  const sizes = unionSizes(...series.map(item => rowsOf(item, op)));
  const t = theme();
  const reportColor = report.kind === 'minio' ? t.minio : t.brand;
  const baselineColor = baseline?.kind === 'minio' ? t.ref : t.neutralA;
  const datasets = [
    barSet(shortLabel(report), sizes.map(size => valueAt(report, op, size, 'throughput')), reportColor),
    ...(baseline ? [barSet(shortLabel(baseline), sizes.map(size => valueAt(baseline, op, size, 'throughput')), baselineColor)] : []),
  ];
  const chartSource = series.map((item, index) =>
    `${index === 0 ? 'Report' : 'Baseline'} · ${sourceLine([item]).replace(/^Source · /, '')}`,
  ).join('<br>');
  const legendItems = [
    { label: `Report · ${shortLabel(report)}`, color: reportColor },
    ...(baseline ? [{ label: `Baseline · ${shortLabel(baseline)}`, color: baselineColor }] : []),
  ];
  const stamp = baseline ? `${shortLabel(report)} vs ${shortLabel(baseline)}` : shortLabel(report);
  const title = `${stamp} · ${op.toUpperCase()} benchmark report · RustFS performance`;
  state.pdfPreviousTitle = document.title;
  document.title = title;

  $('pdf-export-content').innerHTML = `
    <header class="page-head">
      <p class="eyebrow">RustFS performance · Benchmark report · ${esc(op.toUpperCase())}</p>
      <h1>${headline(stamp)}</h1>
      <p class="lede">Generated ${new Date().toISOString().slice(0, 10)}. The baseline is shown separately; test environments may differ.</p>
    </header>
    <section class="pdf-section">
      <h2 class="block-title">1. Test environment</h2>
      <div class="pdf-report-pair">
        <section><h3>${report.kind === 'minio' ? 'MinIO' : 'RustFS'} · Report</h3>${pdfSetup(report)}</section>
        ${baseline ? `<section><h3>${baseline.kind === 'minio' ? 'MinIO' : 'RustFS'} · Baseline</h3>${pdfSetup(baseline)}</section>` : ''}
      </div>
    </section>
    <section class="pdf-section">
      <h2 class="block-title">2. Software version information</h2>
      <div class="pdf-report-pair">
        ${pdfVersion(report, report.kind === 'minio' ? 'MinIO version information' : 'RustFS version information')}
        ${baseline ? pdfVersion(baseline, baseline.kind === 'minio' ? 'MinIO version information' : 'RustFS version information') : ''}
      </div>
    </section>
    <section class="pdf-section">
      <h2 class="block-title">3. Data comparison</h2>
      <figure class="panel pdf-chart-panel">
        <div class="panel-head">
          <div><p class="panel-eyebrow">${esc(op.toUpperCase())} · Throughput · MiB/s</p><h3 class="panel-title">Throughput by object size</h3></div>
          <ul class="legend" aria-label="Chart series">${legendHtml(legendItems)}</ul>
        </div>
        ${sizes.length ? `<div class="chart-frame pdf-chart-frame"><canvas id="pdf-chart" role="img" aria-label="${esc(op.toUpperCase())} throughput comparison by object size"></canvas></div>` : '<p class="table-empty">No data is recorded for this operation.</p>'}
        <figcaption class="source">${chartSource}</figcaption>
      </figure>
      <div class="table-wrap pdf-table-wrap">${
        baseline
          ? compareTable(sizes, report, baseline, null, op, true)
          : reportTable(rowsOf(report, op), op)
      }</div>
      ${baseline ? '<p class="pdf-ratio-note">Ratio = RustFS / MinIO. — appears when the pair lacks a RustFS/MinIO report or a metric value.</p>' : ''}
    </section>`;

  $('pdf-export').hidden = false;
  document.body.classList.add('pdf-exporting');
  window.scrollTo(0, 0);
  await document.fonts?.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  if (sizes.length) {
    makeChart('pdf-chart', {
      type: 'bar',
      data: { labels: sizes, datasets },
      options: chartOptions({ unit: 'MiB/s', labels: true, digits: 2 }),
      plugins: [valueLabels],
    });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }
}

function closePdfExport() {
  if (!document.body.classList.contains('pdf-exporting')) return;
  charts['pdf-chart']?.destroy();
  delete charts['pdf-chart'];
  document.body.classList.remove('pdf-exporting');
  $('pdf-export').hidden = true;
  if (state.pdfPreviousTitle) document.title = state.pdfPreviousTitle;
  state.pdfPreviousTitle = null;
}

async function copyVersion() {
  const report = reports.find(r => r.id === state.id);
  if (!report?.version) return;
  const btn = $('version-copy');
  const label = btn.querySelector('.code-copy-label');
  // The $ prompt is never copied.
  const text = report.version.split('\n').map(l => l.replace(/^\$ /, '')).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    btn.dataset.copied = 'true';
    label.textContent = 'Copied';
  } catch {
    label.textContent = 'Copy failed';
  }
  clearTimeout(copyVersion.t);
  copyVersion.t = setTimeout(() => { btn.dataset.copied = 'false'; label.textContent = 'Copy'; }, 1600);
}

/* ---------------- Compare view ---------------- */

function compareOptions(includeNone) {
  const groups = KINDS.map(k => [k.long, reportsOf(k.id).slice().reverse()]);
  return (includeNone ? '<option value="">None</option>' : '') + groups.map(([label, list]) => (list.length
    ? `<optgroup label="${esc(label)}">${list.map(r => `<option value="${esc(r.id)}">${esc(shortLabel(r))}</option>`).join('')}</optgroup>`
    : '')).join('');
}

function pickCompareDefaults() {
  const ids = new Set(reports.map(r => r.id));
  const valid = id => id && ids.has(id);
  if (!valid(state.a) || !valid(state.b)) {
    const n = nightlies();
    const rust = reports.filter(r => r.kind !== 'minio');
    const pool = n.length > 1 ? n : rust.length > 1 ? rust : reports;
    state.a = pool[pool.length - 2]?.id || pool[0]?.id || null;
    state.b = pool[pool.length - 1]?.id || null;
  }
  if (state.ref == null || (state.ref && !valid(state.ref))) {
    const refs = reportsOf('minio').filter(r => r.id !== state.a && r.id !== state.b);
    state.ref = refs.length ? refs[refs.length - 1].id : '';
  }
}

function renderCompare() {
  const distinct = reports.length;
  const body = $('compare-body');
  const empty = $('compare-empty');
  ['compare-a', 'compare-b', 'compare-ref', 'compare-swap'].forEach(id => { $(id).disabled = distinct < 2; });
  if (distinct < 2) {
    body.hidden = true;
    empty.hidden = false;
    const only = reports[0];
    $('compare-a').innerHTML = compareOptions(false);
    $('compare-b').innerHTML = compareOptions(false);
    $('compare-ref').innerHTML = compareOptions(true);
    empty.innerHTML = emptyState({
      title: 'Compare needs two reports',
      text: only
        ? `One report is published so far: ${esc(shortLabel(only))}. A second run, such as a RustFS nightly build, unlocks the side-by-side view.`
        : 'No reports are published yet. Add Markdown files under reports/ and run the build.',
      href: only ? `#report?kind=${only.kind}&id=${encodeURIComponent(only.id)}` : null,
      action: 'Open the report',
    });
    return;
  }
  body.hidden = false;
  empty.hidden = true;

  pickCompareDefaults();
  $('compare-a').innerHTML = compareOptions(false);
  $('compare-b').innerHTML = compareOptions(false);
  $('compare-ref').innerHTML = compareOptions(true);
  $('compare-a').value = state.a;
  $('compare-b').value = state.b;
  $('compare-ref').value = state.ref || '';

  const a = reports.find(r => r.id === state.a);
  const b = reports.find(r => r.id === state.b);
  const ref = state.ref ? reports.find(r => r.id === state.ref) : null;
  const series = [a, b, ref].filter(Boolean);
  const counts = {};
  OPS.forEach(op => { counts[op] = unionSizes(...series.map(r => rowsOf(r, op))).length; });
  ensureOp('compare', counts);
  const op = state.op.compare;
  const OP = op.toUpperCase();

  // MIXED runs record averages only, so P50 and P99 are unavailable there.
  const latencyOk = op !== 'mixed';
  $('compare-metrics').querySelectorAll('button').forEach(btn => {
    btn.disabled = !latencyOk && /^p\d/.test(btn.dataset.metric);
  });
  if (!latencyOk && /^p\d/.test(state.metric)) state.metric = 'throughput';
  setRadios('compare-metrics', 'metric', state.metric);
  const m = METRICS[state.metric];

  // Colours: the reference series is red. The newer RustFS run is Signal Blue, the older one a strong neutral.
  // A MinIO report used as A or B keeps Teal.
  const t = theme();
  const colors = new Map();
  let blueUsed = false;
  [b, a, ref].forEach(r => {
    if (!r || colors.has(r)) return;
    if (ref && r === ref) colors.set(r, t.ref);
    else if (r.kind === 'minio') colors.set(r, t.minio);
    else if (!blueUsed) { colors.set(r, t.brand); blueUsed = true; } else colors.set(r, t.neutralA);
  });
  const key = r => colors.get(r);
  document.querySelector('#view-compare .key-a').style.background = key(a);
  document.querySelector('#view-compare .key-b').style.background = key(b);
  document.querySelector('#view-compare .key-ref').style.background = ref ? key(ref) : 'transparent';
  document.querySelector('#view-compare .key-ref').style.outline = ref ? '' : `1px solid ${t.axis}`;

  const sizes = unionSizes(...series.map(r => rowsOf(r, op)));
  const shared = sizes.filter(s => rowAt(a, op, s) && rowAt(b, op, s));
  const hs = headlineSize(shared.length ? shared : sizes);
  const va = valueAt(a, op, hs, state.metric);
  const vb = valueAt(b, op, hs, state.metric);
  const d = pct(va, vb);
  const info = deltaInfo(d, m.higher);

  // Finding
  let finding;
  if (a === b) finding = 'Report A and report B are the same run. Pick two different runs.';
  else if (d == null) finding = `${OP} ${m.name} for ${shortLabel(b)} and ${shortLabel(a)}`;
  else if (Math.abs(d) <= 1) finding = `At ${sizeText(hs)}, ${OP} ${m.name} of ${shortLabel(b)} is within 1% of ${shortLabel(a)}`;
  else finding = `At ${sizeText(hs)}, ${OP} ${m.name} of ${shortLabel(b)} is ${fmt(Math.abs(d), 1)}% ${d > 0 ? 'higher' : 'lower'} than ${shortLabel(a)}`;
  $('compare-finding').innerHTML = headline(finding);
  $('compare-eyebrow').innerHTML = lbl(`${OP} · ${m.unit}`);
  $('compare-meta').textContent = `B relative to A, matched by object size on one zero-based scale.${ref ? ` ${shortLabel(ref)} is drawn in red as a reference.` : ''} Each report keeps its own environment; check the setup of each before reading a gap as a regression.`;
  document.title = `${seriesLegend(a, 'A')} vs ${seriesLegend(b, 'B')} · Compare · RustFS performance`;

  renderOpTabs('compare-ops', 'compare', counts);

  const sep = '<span class="sep">·</span>';
  const tiles = [
    tile({ label: seriesLegend(a, 'A'), key: key(a), value: fmtAuto(va), unit: m.unit, missing: va == null, foot: `${OP}${sep}${esc(sizeText(hs || '—'))}` }),
    tile({ label: seriesLegend(b, 'B'), key: key(b), value: fmtAuto(vb), unit: m.unit, missing: vb == null, foot: `${OP}${sep}${esc(sizeText(hs || '—'))}` }),
    tile({ label: 'Change · B vs A', value: `<span class="${info.cls}">${info.text}</span>`, missing: d == null, foot: info.word ? `${m.higher ? 'Higher' : 'Lower'} is better${sep}${info.word}` : 'Needs both values' }),
  ];
  if (ref) {
    const vr = valueAt(ref, op, hs, state.metric);
    tiles.push(tile({ label: `Ref · ${shortLabel(ref)}`, key: key(ref), value: fmtAuto(vr), unit: m.unit, missing: vr == null, foot: `${OP}${sep}${esc(sizeText(hs || '—'))}` }));
  } else {
    tiles.push(tile({ label: 'Object sizes', value: String(shared.length), unit: `of ${sizes.length}`, foot: 'Measured in both A and B' }));
  }
  $('compare-tiles').innerHTML = tiles.join('');

  // Main chart
  const title = `${OP} ${m.name} by object size`;
  $('compare-eyebrow-2').innerHTML = lbl(`${m.name} · ${m.unit}`);
  $('compare-title').textContent = title;
  $('compare-legend').innerHTML = legendHtml([
    { label: seriesLegend(a, 'A'), color: key(a) },
    { label: seriesLegend(b, 'B'), color: key(b) },
    ...(ref ? [{ label: seriesLegend(ref, 'ref'), color: key(ref) }] : []),
  ]);
  $('compare-source').innerHTML = sourceLine(series);
  sizePlot('compare-chart', sizes.length, series.length);
  const barLabel = r => (ref && r === ref ? seriesLegend(r, 'ref') : r === a ? seriesLegend(r, 'A') : seriesLegend(r, 'B'));
  const main = makeChart('compare-chart', {
    type: 'bar',
    data: { labels: sizes, datasets: series.map(r => barSet(barLabel(r), sizes.map(s => valueAt(r, op, s, state.metric)), key(r))) },
    options: chartOptions({ unit: m.unit, labels: true, digits: m.digits, full: true }),
    plugins: [valueLabels],
  });
  main.canvas.setAttribute('aria-label', `${finding}. Values are listed in the table below.`);

  // Latency companion chart
  const latId = op === 'mixed' ? 'put_avg_ms' : state.metric === 'p99_ms' ? 'p50_ms' : 'p99_ms';
  const lm = METRICS[latId];
  const latTitle = `${op === 'mixed' ? 'MIXED' : OP} ${lm.name} by object size`;
  $('compare-latency-title').textContent = latTitle;
  $('compare-latency-source').innerHTML = sourceLine(series);
  sizePlot('compare-latency-chart', sizes.length, series.length);
  const lat = makeChart('compare-latency-chart', {
    type: 'bar',
    data: { labels: sizes, datasets: series.map(r => barSet(barLabel(r), sizes.map(s => valueAt(r, op, s, latId)), key(r))) },
    options: chartOptions({ unit: 'ms', labels: true, digits: 1, full: true }),
    plugins: [valueLabels],
  });
  lat.canvas.setAttribute('aria-label', `${latTitle}. Values are listed in the table below.`);

  $('compare-table').innerHTML = compareTable(sizes, a, b, ref, op);
}

function compareTable(sizes, a, b, ref, op, ratio = false) {
  const ids = op === 'mixed' ? ['throughput', 'objps', 'get_avg_ms', 'put_avg_ms'] : ['throughput', 'objps', 'p50_ms', 'p99_ms'];
  // The selected metric leads.
  const ordered = ids.includes(state.metric) ? [state.metric, ...ids.filter(i => i !== state.metric)] : ids;
  const span = ref ? 4 : 3;
  const rustfs = a.kind === 'minio' ? b : a;
  const minio = a.kind === 'minio' ? a : b;
  const hasRustfsMinioPair = rustfs.kind !== 'minio' && minio.kind === 'minio';
  const top = [`<th rowspan="2" scope="col">Object size</th>`].concat(ordered.map(id => {
    const m = METRICS[id];
    return `<th colspan="${span}" class="group-start" scope="colgroup">${esc(m.short === 'MiB/s' ? 'Throughput' : m.short === 'obj/s' ? 'Objects' : m.short)} <span class="sub" style="display:inline">${m.unit}</span></th>`;
  }));
  const sub = [];
  ordered.forEach(() => {
    sub.push(`<th class="num group-start" scope="col">${columnHead('A', a)}</th><th class="num" scope="col">${columnHead('B', b)}</th><th class="num" scope="col">${ratio ? 'Ratio' : 'Change'}</th>`);
    if (ref) sub.push('<th class="num" scope="col">Ref</th>');
  });
  const body = sizes.map(size => {
    const cells = [`<td class="size">${esc(sizeText(size))}</td>`];
    ordered.forEach(id => {
      const m = METRICS[id];
      const va = valueAt(a, op, size, id);
      const vb = valueAt(b, op, size, id);
      const ratioResult = ratio && hasRustfsMinioPair
        ? safeRatio(valueAt(rustfs, op, size, id), valueAt(minio, op, size, id))
        : null;
      const ratioText = ratioResult == null
        ? '<span class="dim">—</span>'
        : `${fmtCell(ratioResult, 2)}×`;
      const info = deltaInfo(pct(va, vb), m.higher);
      cells.push(`<td class="num group-start">${fmtCell(va, m.digits)}</td><td class="num lead">${fmtCell(vb, m.digits)}</td><td class="num ${ratio ? '' : info.cls}">${ratio ? ratioText : info.text}</td>`);
      if (ref) cells.push(`<td class="num dim">${fmtCell(valueAt(ref, op, size, id), m.digits)}</td>`);
    });
    return `<tr>${cells.join('')}</tr>`;
  }).join('');
  return `<table><thead><tr class="group">${top.join('')}</tr><tr>${sub.join('')}</tr></thead><tbody>${body}</tbody></table>`;
}

/* ---------------- Trends view ---------------- */

function renderTrends() {
  const series = nightlies();
  const body = $('trend-body');
  const empty = $('trend-empty');
  $('trend-metric').disabled = !series.length;
  $('trend-size').disabled = !series.length;
  if (!series.length) {
    body.hidden = true;
    empty.hidden = false;
    $('trend-metric').innerHTML = '<option>Throughput</option>';
    $('trend-size').innerHTML = '<option>1 MiB</option>';
    const latest = reports[reports.length - 1];
    empty.innerHTML = emptyState({
      title: 'No nightly runs published yet',
      text: 'Trend points come from dated nightly reports, <code>reports/YYYY-MM-DD.md</code>. Each night adds one point per object size once the nightly workflow uploads here.',
      href: latest ? `#report?kind=${latest.kind}&id=${encodeURIComponent(latest.id)}` : null,
      action: 'Open the latest report',
    });
    return;
  }
  body.hidden = false;
  empty.hidden = true;

  const counts = {};
  OPS.forEach(op => { counts[op] = unionSizes(...series.map(r => rowsOf(r, op))).length; });
  ensureOp('trends', counts);
  const op = state.op.trends;
  const OP = op.toUpperCase();

  const allowed = TREND_METRICS[op];
  if (!allowed.includes(state.tMetric)) state.tMetric = 'throughput';
  $('trend-metric').innerHTML = allowed.map(id => {
    const m = METRICS[id];
    return `<option value="${id}">${esc(cap(m.name))} (${m.unit})</option>`;
  }).join('');
  $('trend-metric').value = state.tMetric;

  const sizes = unionSizes(...series.map(r => rowsOf(r, op)));
  if (!sizes.includes(state.tSize)) state.tSize = sizes.includes('1MiB') ? '1MiB' : sizes[0];
  $('trend-size').innerHTML = sizes.map(s => `<option value="${esc(s)}">${esc(sizeText(s))}</option>`).join('');
  $('trend-size').value = state.tSize;

  const m = METRICS[state.tMetric];
  const size = state.tSize;
  const values = series.map(r => valueAt(r, op, size, state.tMetric));
  const points = series.map((r, i) => ({ r, v: values[i] })).filter(p => p.v != null);
  // One slot per calendar day, so a night without a report is a real gap in the line.
  const days = calendar(series[0].date, series[series.length - 1].date);
  const byDay = new Map(series.map((r, i) => [r.date, values[i]]));
  const dayValues = days.map(d => (byDay.has(d) ? byDay.get(d) : null));
  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const d = last && prev ? pct(prev.v, last.v) : null;
  const info = deltaInfo(d, m.higher);
  const subject = `${OP} ${m.name} at ${sizeText(size)}`;

  let finding;
  if (!last) finding = `No nightly ${OP} points at ${sizeText(size)} for this metric`;
  else if (!prev) finding = `${subject}: ${fmtAuto(last.v)} ${m.unit} on ${shortLabel(last.r)}, the only nightly point so far`;
  else if (Math.abs(d) <= 1) finding = `${subject} holds at ${fmtAuto(last.v)} ${m.unit} on ${shortLabel(last.r)}, within 1% of the previous night`;
  else finding = `${subject} is ${fmtAuto(last.v)} ${m.unit} on ${shortLabel(last.r)}, ${fmt(Math.abs(d), 1)}% ${d > 0 ? 'higher' : 'lower'} than the previous night`;
  $('trend-finding').innerHTML = headline(finding);
  $('trend-eyebrow').innerHTML = lbl(`${OP} · ${sizeText(size)} · ${series.length} ${series.length === 1 ? 'night' : 'nights'}`);

  renderOpTabs('trend-ops', 'trends', counts);

  const sep = '<span class="sep">·</span>';
  const lo = points.reduce((x, p) => (!x || p.v < x.v ? p : x), null);
  const hi = points.reduce((x, p) => (!x || p.v > x.v ? p : x), null);
  $('trend-tiles').innerHTML = [
    tile({ label: 'Latest', value: fmtAuto(last?.v), unit: m.unit, missing: !last, foot: last ? shortLabel(last.r) : 'No data' }),
    tile({ label: 'Vs previous night', value: `<span class="${info.cls}">${info.text}</span>`, missing: d == null, foot: prev ? `${shortLabel(prev.r)}${sep}${fmtAuto(prev.v)} ${m.unit}` : 'Needs two nights' }),
    tile({ label: 'Lowest', value: fmtAuto(lo?.v), unit: m.unit, missing: !lo, foot: lo ? shortLabel(lo.r) : 'No data' }),
    tile({ label: 'Highest', value: fmtAuto(hi?.v), unit: m.unit, missing: !hi, foot: hi ? shortLabel(hi.r) : 'No data' }),
  ].join('');

  const title = `${subject} per nightly run`;
  $('trend-panel-eyebrow').innerHTML = lbl(`${m.name} · ${m.unit}`);
  $('trend-title').textContent = title;
  const first = series[0];
  const missingNights = days.length - series.length;
  $('trend-source').innerHTML = `Source · ${missingNights > 0 ? `${missingNights} ${missingNights === 1 ? 'night' : 'nights'} without a report · ` : ''}${series.length} nightly ${series.length === 1 ? 'report' : 'reports'} · <span class="nowrap">${shortLabel(first)} to ${shortLabel(series[series.length - 1])}</span> · <a href="${REPO}/tree/main/reports">reports/</a>`;
  const t = theme();
  const chart = makeChart('trend-chart', {
    type: 'line',
    data: { labels: days, datasets: [lineSet(m.short, dayValues, t.brand, { emphasizeLast: true })] },
    options: chartOptions({ unit: m.unit, xDates: true, digits: m.digits }),
  });
  chart.canvas.setAttribute('aria-label', `${finding}. Values are listed in the table below.`);

  const rowsHtml = series.map((r, i) => {
    const v = values[i];
    let p = null;
    for (let j = i - 1; j >= 0; j--) { if (values[j] != null) { p = values[j]; break; } }
    const di = deltaInfo(pct(p, v), m.higher);
    const run = safeGithub(r.run_url);
    return `<tr><td><a href="#report?kind=nightly&id=${encodeURIComponent(r.id)}&op=${op}">${esc(shortLabel(r))}</a></td><td class="num">${fmtCell(v, m.digits)}</td><td class="num ${di.cls}">${di.text}</td><td>${run ? `<a href="${esc(run)}">Run</a>` : '<span class="dim">—</span>'}</td></tr>`;
  }).reverse().join('');
  $('trend-table').innerHTML = `<table><thead><tr><th scope="col">Date</th><th class="num" scope="col">${esc(cap(m.name))}<span class="sub">${m.unit}</span></th><th class="num" scope="col">Vs previous</th><th scope="col">Workflow</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
}
