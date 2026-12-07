/* RustFS performance dashboard. Public, no login. */
const SIGNAL = '#0062FF';
const GREY = '#424853';
const GREY2 = '#9AA0AC';
const TEAL = '#00AEAE';
const VIOLET = '#7D5BE6';
const INK = '#0B0E14';
const MUTED = '#5A616D';
const GRID = '#DCE0E6';

const METRICS = [
  { id: 'throughput', label: 'Throughput (MiB/s)', unit: 'MiB/s', higher: true },
  { id: 'objps', label: 'Objects / s', unit: 'obj/s', higher: true },
  { id: 'avg_ms', label: 'Average latency (ms)', unit: 'ms', higher: false },
  { id: 'p50_ms', label: 'P50 latency (ms)', unit: 'ms', higher: false },
  { id: 'p90_ms', label: 'P90 latency (ms)', unit: 'ms', higher: false },
  { id: 'p99_ms', label: 'P99 latency (ms)', unit: 'ms', higher: false },
  { id: 'ttfb_avg_ms', label: 'TTFB average (ms)', unit: 'ms', higher: false },
  { id: 'ttfb_p99_ms', label: 'TTFB P99 (ms)', unit: 'ms', higher: false },
];

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

let reports = [];
let view = 'report';
let ops = { report: 'get', compare: 'get', trends: 'get' };
let compareMetric = 'throughput';
let throughputChart;
let latencyChart;
let compareChart;
let compareLatencyChart;
let trendChart;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
Chart.defaults.color = MUTED;
Chart.defaults.borderColor = GRID;
Chart.defaults.font.family = 'Geist, sans-serif';
Chart.defaults.font.size = 12;
if (reduceMotion) Chart.defaults.animation = false;

document.addEventListener('DOMContentLoaded', () => {
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init);
  else init();
});

async function init() {
  bind();
  try {
    const res = await fetch('reports.json');
    if (!res.ok) throw new Error(String(res.status));
    reports = await res.json();
  } catch {
    document.getElementById('load-error').hidden = false;
    return;
  }
  fillKinds();
  fillTrendMetrics();
  fillCompare();
  applyRoute();
  window.addEventListener('hashchange', applyRoute);
}

function bind() {
  document.querySelectorAll('.nav a').forEach(a => {
    a.addEventListener('click', () => { /* hashchange renders */ });
  });
  document.getElementById('report-kind').addEventListener('change', () => {
    fillReportDates();
    renderReport();
  });
  document.getElementById('report-year').addEventListener('change', () => {
    fillReportMonths();
    renderReport();
  });
  document.getElementById('report-month').addEventListener('change', () => {
    fillReportSelect();
    renderReport();
  });
  document.getElementById('report-select').addEventListener('change', () => {
    writeHash();
    renderReport();
  });
  bindTabs('report-ops', 'report');
  bindTabs('compare-ops', 'compare');
  bindTabs('trend-ops', 'trends');
  document.querySelectorAll('#compare-metrics .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#compare-metrics .tab').forEach(t => t.classList.remove('is-on'));
      tab.classList.add('is-on');
      compareMetric = tab.dataset.metric;
      renderCompare();
    });
  });
  ['compare-a', 'compare-b', 'compare-ref'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      writeHash();
      renderCompare();
    });
  });
  document.getElementById('trend-metric').addEventListener('change', () => { writeHash(); renderTrends(); });
  document.getElementById('trend-size').addEventListener('change', () => { writeHash(); renderTrends(); });
}

function bindTabs(id, key) {
  document.querySelectorAll(`#${id} .tab`).forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll(`#${id} .tab`).forEach(t => t.classList.remove('is-on'));
      tab.classList.add('is-on');
      ops[key] = tab.dataset.op;
      writeHash();
      if (key === 'report') renderReport();
      else if (key === 'compare') renderCompare();
      else renderTrends();
    });
  });
}

function applyRoute() {
  const raw = (location.hash || '#report').slice(1);
  const [name, query] = raw.split('?');
  view = ['report', 'compare', 'trends'].includes(name) ? name : 'report';
  const params = new URLSearchParams(query || '');
  document.querySelectorAll('.nav a').forEach(a => {
    a.classList.toggle('is-on', a.dataset.view === view);
  });
  document.querySelectorAll('.view').forEach(el => {
    el.hidden = el.id !== `view-${view}`;
  });
  if (params.get('op')) setOp(view, params.get('op'));
  if (view === 'report') {
    if (params.get('kind')) document.getElementById('report-kind').value = params.get('kind');
    fillReportDates();
    const id = params.get('id');
    if (id && reports.some(r => r.id === id)) {
      const report = reports.find(r => r.id === id);
      document.getElementById('report-kind').value = report.kind;
      fillReportDates();
      if (/^\d{4}-\d{2}-\d{2}$/.test(report.date)) {
        document.getElementById('report-year').value = report.date.slice(0, 4);
        fillReportMonths();
        document.getElementById('report-month').value = report.date.slice(5, 7);
        fillReportSelect();
      }
      document.getElementById('report-select').value = id;
    }
    renderReport();
  } else if (view === 'compare') {
    if (params.get('a')) document.getElementById('compare-a').value = params.get('a');
    if (params.get('b')) document.getElementById('compare-b').value = params.get('b');
    if (params.get('ref')) document.getElementById('compare-ref').value = params.get('ref');
    if (params.get('metric')) {
      compareMetric = params.get('metric');
      document.querySelectorAll('#compare-metrics .tab').forEach(t => {
        t.classList.toggle('is-on', t.dataset.metric === compareMetric);
      });
    }
    renderCompare();
  } else {
    if (params.get('metric')) document.getElementById('trend-metric').value = params.get('metric');
    fillTrendSizes();
    if (params.get('size')) document.getElementById('trend-size').value = params.get('size');
    renderTrends();
  }
}

function setOp(key, op) {
  if (!['get', 'put', 'mixed'].includes(op)) return;
  ops[key] = op;
  const map = { report: 'report-ops', compare: 'compare-ops', trends: 'trend-ops' };
  document.querySelectorAll(`#${map[key]} .tab`).forEach(t => {
    t.classList.toggle('is-on', t.dataset.op === op);
  });
}

function writeHash() {
  const params = new URLSearchParams();
  params.set('op', ops[view]);
  if (view === 'report') {
    params.set('kind', document.getElementById('report-kind').value);
    const id = document.getElementById('report-select').value;
    if (id) params.set('id', id);
  } else if (view === 'compare') {
    params.set('a', document.getElementById('compare-a').value);
    params.set('b', document.getElementById('compare-b').value);
    params.set('ref', document.getElementById('compare-ref').value);
    params.set('metric', compareMetric);
  } else {
    params.set('metric', document.getElementById('trend-metric').value);
    params.set('size', document.getElementById('trend-size').value);
  }
  const next = `#${view}?${params}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

function byDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1; }

function fillKinds() {
  const sel = document.getElementById('report-kind');
  sel.innerHTML = [
    ['nightly', 'Nightly build'],
    ['snapshot', 'Release'],
    ['minio', 'MinIO Baseline'],
  ].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
}

function pool() {
  const kind = document.getElementById('report-kind').value || 'nightly';
  return reports.filter(r => r.kind === kind).sort(byDate);
}

function fillReportDates() {
  const list = pool();
  const years = [...new Set(list.map(r => r.date.slice(0, 4)).filter(y => /^\d{4}$/.test(y)))].sort();
  const yearSel = document.getElementById('report-year');
  yearSel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
  yearSel.disabled = !years.length;
  if (years.length) yearSel.value = years[years.length - 1];
  fillReportMonths();
}

function fillReportMonths() {
  const year = document.getElementById('report-year').value;
  const list = pool().filter(r => r.date.startsWith(year));
  const months = [...new Set(list.map(r => r.date.slice(5, 7)).filter(m => /^\d{2}$/.test(m)))].sort();
  const monthSel = document.getElementById('report-month');
  monthSel.innerHTML = months.map(m => `<option value="${m}">${MONTHS[parseInt(m, 10)] || m}</option>`).join('');
  monthSel.disabled = !months.length;
  if (months.length) monthSel.value = months[months.length - 1];
  fillReportSelect();
}

function fillReportSelect() {
  const year = document.getElementById('report-year').value;
  const month = document.getElementById('report-month').value;
  let list = pool();
  if (year && month) {
    const dated = list.filter(r => r.date.startsWith(`${year}-${month}`));
    if (dated.length) list = dated;
  }
  const sel = document.getElementById('report-select');
  sel.innerHTML = list.map(r => `<option value="${esc(r.id)}">${esc(optionLabel(r))}</option>`).join('');
  if (list.length) sel.value = list[list.length - 1].id;
}

function fillCompare() {
  const groups = [
    ['Nightly build', reports.filter(r => r.kind === 'nightly').sort(byDate)],
    ['Release', reports.filter(r => r.kind === 'snapshot').sort(byDate)],
    ['MinIO Baseline', reports.filter(r => r.kind === 'minio').sort(byDate)],
  ];
  const html = groups.map(([label, list]) => {
    if (!list.length) return '';
    return `<optgroup label="${label}">${list.map(r => `<option value="${esc(r.id)}">${esc(optionLabel(r))}</option>`).join('')}</optgroup>`;
  }).join('');
  document.getElementById('compare-a').innerHTML = html;
  document.getElementById('compare-b').innerHTML = html;
  const nightlies = reports.filter(r => r.kind === 'nightly').sort(byDate);
  if (nightlies.length > 1) {
    document.getElementById('compare-a').value = nightlies[nightlies.length - 2].id;
    document.getElementById('compare-b').value = nightlies[nightlies.length - 1].id;
  }
  const refs = reports.filter(r => r.kind === 'minio').sort(byDate);
  document.getElementById('compare-ref').innerHTML = `<option value="">None</option>` + refs.map(r => `<option value="${esc(r.id)}">${esc(optionLabel(r))}</option>`).join('');
  if (refs.length) document.getElementById('compare-ref').value = refs[refs.length - 1].id;
}

function fillTrendMetrics() {
  document.getElementById('trend-metric').innerHTML = METRICS.map(m => `<option value="${m.id}">${m.label}</option>`).join('');
  fillTrendSizes();
}

function fillTrendSizes() {
  const sizes = new Set();
  nightlies().forEach(r => rowsOf(r, 'get').forEach(row => sizes.add(row.size)));
  const ordered = [...sizes].sort(sizeCompare);
  const sel = document.getElementById('trend-size');
  const prev = sel.value;
  sel.innerHTML = ordered.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  if (ordered.includes(prev)) sel.value = prev;
  else if (ordered.includes('1MiB')) sel.value = '1MiB';
}

function nightlies() {
  return reports.filter(r => r.kind === 'nightly' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort(byDate);
}

function optionLabel(r) {
  const title = r.title.length > 64 ? `${r.title.slice(0, 62)}…` : r.title;
  return /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? `${r.date}  ${title}` : title;
}

function rowsOf(report, op) {
  return (report && report[op]) || [];
}

function valueOf(row, op, metric) {
  if (!row) return null;
  if (metric === 'throughput') return row.throughput_mib;
  if (metric === 'objps') return row.obj_per_sec;
  if (op === 'mixed') {
    if (metric === 'avg_ms' || metric === 'get_avg') return row.get_avg_ms;
    if (metric === 'put_avg') return row.put_avg_ms;
  }
  return row[metric] ?? null;
}

function peak(rows, key) {
  let best = null;
  rows.forEach(row => {
    const v = row[key];
    if (v == null) return;
    if (!best || v > best.v) best = { size: row.size, v };
  });
  return best;
}

function renderReport() {
  const id = document.getElementById('report-select').value;
  const report = reports.find(r => r.id === id);
  const op = ops.report;
  const box = document.getElementById('report-kpis');
  if (!report) {
    box.innerHTML = '';
    document.getElementById('report-finding').textContent = 'No report in this set.';
    return;
  }
  const rows = rowsOf(report, op);
  const best = peak(rows, 'throughput_mib');
  const opName = op.toUpperCase();
  document.getElementById('report-finding').textContent = best
    ? `${opName} throughput peaks at ${best.size} (${fmt(best.v, 2)} MiB/s).`
    : `${opName} has no throughput rows in this report.`;
  document.getElementById('throughput-title').textContent = `${opName} throughput by object size`;
  document.getElementById('latency-title').textContent = op === 'mixed'
    ? 'MIXED average latency by object size'
    : `${opName} latency by object size`;

  const bits = [];
  if (report.environment) bits.push(report.environment);
  if (report.config.concurrency) bits.push(`concurrency ${report.config.concurrency}`);
  if (report.config.duration) bits.push(`round ${report.config.duration}`);
  bits.push(`source ${report.id}.md`);
  const run = safeGithub(report.run_url);
  document.getElementById('report-meta').innerHTML = `${esc(bits.filter(Boolean).join(' · '))}${run ? ` · <a href="${esc(run)}">workflow run</a>` : ''} · <a href="https://github.com/rustfs/performance/blob/main/reports/${encodeURIComponent(report.id)}.md">markdown</a>`;

  const ver = document.getElementById('report-version');
  const missing = document.getElementById('version-missing');
  if (report.version) {
    ver.hidden = false;
    ver.textContent = report.version;
    missing.hidden = true;
  } else {
    ver.hidden = true;
    ver.textContent = '';
    missing.hidden = false;
  }

  const kindNote = report.kind === 'minio'
    ? 'MinIO Baseline'
    : report.kind === 'snapshot' ? 'Release' : 'Nightly build';
  box.innerHTML = [
    kpi('Report', report.date, false),
    kpi('Set', kindNote, false),
    kpi('Concurrency', report.config.concurrency ? String(report.config.concurrency) : '—', false),
    kpi(`${opName} peak`, best ? fmt(best.v, best.v >= 100 ? 0 : 2) : '—', true),
  ].join('');

  drawThroughput(rows, op);
  drawLatency(rows, op);
  document.getElementById('report-table').innerHTML = reportTable(rows, op);
}

function kpi(label, value, focal) {
  return `<div class="kpi${focal ? ' focal' : ''}"><span class="eyebrow">${esc(label)}</span><b>${esc(value)}</b></div>`;
}

function drawThroughput(rows, op) {
  const ctx = document.getElementById('throughput-chart');
  if (throughputChart) throughputChart.destroy();
  throughputChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(r => r.size),
      datasets: [{
        label: 'Throughput (MiB/s)',
        data: rows.map(r => r.throughput_mib),
        backgroundColor: SIGNAL,
        borderColor: SIGNAL,
        borderWidth: 0,
        borderRadius: 0,
      }],
    },
    options: chartOptions('Object size', 'Throughput (MiB/s)'),
  });
}

function drawLatency(rows, op) {
  const ctx = document.getElementById('latency-chart');
  if (latencyChart) latencyChart.destroy();
  const datasets = op === 'mixed'
    ? [
      lineSet('GET average (ms)', rows.map(r => r.get_avg_ms), TEAL),
      lineSet('PUT average (ms)', rows.map(r => r.put_avg_ms), VIOLET),
    ]
    : [
      lineSet('Average (ms)', rows.map(r => r.avg_ms), TEAL),
      lineSet('P99 (ms)', rows.map(r => r.p99_ms), VIOLET),
    ];
  latencyChart = new Chart(ctx, {
    type: 'line',
    data: { labels: rows.map(r => r.size), datasets },
    options: chartOptions('Object size', 'Latency (ms)'),
  });
}

function lineSet(label, data, color) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: color,
    pointStyle: 'rect',
    pointRadius: 4,
    pointHoverRadius: 5,
    borderWidth: 2,
    tension: 0,
    fill: false,
  };
}

function chartOptions(xTitle, yTitle) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduceMotion ? false : undefined,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { usePointStyle: true, pointStyle: 'rect', boxWidth: 10, boxHeight: 10, color: INK } },
      tooltip: { callbacks: { label: c => `${c.dataset.label}: ${c.parsed.y == null ? '—' : fmt(c.parsed.y, 2)}` } },
    },
    scales: {
      x: {
        title: { display: true, text: xTitle, color: MUTED },
        grid: { display: false },
        ticks: { color: MUTED, font: { family: 'Archivo Expanded, Archivo, sans-serif' } },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: yTitle, color: MUTED },
        grid: { color: GRID },
        ticks: { color: MUTED, font: { family: 'Archivo Expanded, Archivo, sans-serif' } },
      },
    },
  };
}

function reportTable(rows, op) {
  if (!rows.length) return '<p class="meta">No rows for this operation.</p>';
  if (op === 'mixed') {
    return `<table><thead><tr>
      <th>Object size</th><th class="num">Throughput (MiB/s)</th><th class="num">obj/s</th>
      <th class="num">GET avg (ms)</th><th class="num">PUT avg (ms)</th>
    </tr></thead><tbody>${rows.map(r => `<tr>
      <td>${esc(r.size)}</td>
      <td class="num">${fmtCell(r.throughput_mib, 2)}</td>
      <td class="num">${fmtCell(r.obj_per_sec, 2)}</td>
      <td class="num">${fmtCell(r.get_avg_ms, 1)}</td>
      <td class="num">${fmtCell(r.put_avg_ms, 1)}</td>
    </tr>`).join('')}</tbody></table>`;
  }
  return `<table><thead><tr>
    <th>Object size</th><th class="num">Throughput (MiB/s)</th><th class="num">obj/s</th>
    <th class="num">Avg (ms)</th><th class="num">P50</th><th class="num">P90</th><th class="num">P99</th>
    <th class="num">TTFB avg</th><th class="num">TTFB P99</th>
  </tr></thead><tbody>${rows.map(r => `<tr>
    <td>${esc(r.size)}</td>
    <td class="num">${fmtCell(r.throughput_mib, 2)}</td>
    <td class="num">${fmtCell(r.obj_per_sec, 2)}</td>
    <td class="num">${fmtCell(r.avg_ms, 1)}</td>
    <td class="num">${fmtCell(r.p50_ms, 1)}</td>
    <td class="num">${fmtCell(r.p90_ms, 1)}</td>
    <td class="num">${fmtCell(r.p99_ms, 1)}</td>
    <td class="num">${fmtCell(r.ttfb_avg_ms, 1)}</td>
    <td class="num">${fmtCell(r.ttfb_p99_ms, 1)}</td>
  </tr>`).join('')}</tbody></table>`;
}

function renderCompare() {
  const a = reports.find(r => r.id === document.getElementById('compare-a').value);
  const b = reports.find(r => r.id === document.getElementById('compare-b').value);
  const refId = document.getElementById('compare-ref').value;
  const ref = refId ? reports.find(r => r.id === refId) : null;
  const op = ops.compare;
  const metric = METRICS.find(m => m.id === compareMetric) || METRICS[0];
  if (!a || !b) return;
  const sizes = unionSizes(rowsOf(a, op), rowsOf(b, op), ref ? rowsOf(ref, op) : []);
  const series = [a, b, ref].filter(Boolean);
  let rustCount = 0;
  const datasets = series.map(report => {
    const data = sizes.map(size => {
      const row = rowsOf(report, op).find(r => r.size === size);
      return valueOf(row, op, metric.id);
    });
    let color = GREY2;
    if (report.kind !== 'minio') color = rustCount++ === 0 ? SIGNAL : GREY;
    return {
      label: legend(report),
      data,
      backgroundColor: color,
      borderColor: color,
      borderWidth: 0,
      borderRadius: 0,
    };
  });
  const va = metricValue(a, op, '1MiB', metric.id);
  const vb = metricValue(b, op, '1MiB', metric.id);
  const delta = pct(va, vb);
  document.getElementById('compare-finding').textContent = delta == null
    ? `${op.toUpperCase()} ${metric.label} for ${legend(a)} and ${legend(b)}.`
    : `At 1 MiB, ${legend(b)} is ${delta > 0 ? '+' : '−'}${fmt(Math.abs(delta), 1)}% versus ${legend(a)} on ${op.toUpperCase()} ${metric.unit}.`;
  document.getElementById('compare-title').textContent = `${op.toUpperCase()} ${metric.label} by object size`;
  document.getElementById('compare-unit').textContent = metric.unit;
  document.getElementById('compare-meta').textContent = 'Change is report B relative to report A. Higher object rate is a gain. Higher P50 and P99 are slower. MIXED rows do not record P50 or P99.';

  if (compareChart) compareChart.destroy();
  compareChart = new Chart(document.getElementById('compare-chart'), {
    type: 'bar',
    data: { labels: sizes, datasets },
    options: chartOptions('Object size', metric.unit),
  });
  drawCompareLatency(sizes, a, b, ref, op, metric);
  document.getElementById('compare-table').innerHTML = compareTable(sizes, a, b, ref, op, metric);
}

function drawCompareLatency(sizes, a, b, ref, op, metric) {
  const showBoth = metric.id !== 'p50_ms' && metric.id !== 'p99_ms';
  const specs = showBoth
    ? [{ id: 'p50_ms', name: 'P50' }, { id: 'p99_ms', name: 'P99' }]
    : [{ id: metric.id === 'p50_ms' ? 'p99_ms' : 'p50_ms', name: metric.id === 'p50_ms' ? 'P99' : 'P50' }];
  document.getElementById('compare-latency-title').textContent = showBoth
    ? `${op.toUpperCase()} P50 and P99 latency`
    : `${op.toUpperCase()} ${specs[0].name} latency`;
  const datasets = [];
  specs.forEach(spec => {
    [a, b, ref].filter(Boolean).forEach(report => {
      const color = report.kind === 'minio'
        ? (spec.name === 'P99' ? '#C4C9D2' : GREY2)
        : spec.name === 'P99'
          ? (report === a ? TEAL : VIOLET)
          : (report === a ? SIGNAL : GREY);
      datasets.push({
        label: `${legend(report)} ${spec.name}`,
        data: sizes.map(size => metricValue(report, op, size, spec.id)),
        backgroundColor: color,
        borderColor: color,
        borderWidth: 0,
        borderRadius: 0,
      });
    });
  });
  if (compareLatencyChart) compareLatencyChart.destroy();
  compareLatencyChart = new Chart(document.getElementById('compare-latency-chart'), {
    type: 'bar',
    data: { labels: sizes, datasets },
    options: chartOptions('Object size', 'Latency (ms)'),
  });
}

function metricValue(report, op, size, metricId) {
  const key = metricId === 'throughput' ? 'throughput_mib'
    : metricId === 'objps' ? 'obj_per_sec'
    : metricId;
  return valueAt(report, op, size, key);
}

function deltaCell(from, to, higher) {
  const d = pct(from, to);
  const cls = d == null || Math.abs(d) <= 1 ? 'flat' : (d > 0) === higher ? 'up' : 'down';
  const text = d == null ? '—' : `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 1)}%`;
  return `<td class="num ${cls}">${text}</td>`;
}

function compareTable(sizes, a, b, ref, op, metric) {
  const groups = [];
  if (metric.id === 'throughput') groups.push({ id: 'throughput', label: 'MiB/s', digits: 2, higher: true });
  groups.push(
    { id: 'objps', label: 'obj/s', digits: 2, higher: true },
    { id: 'p50_ms', label: 'P50 ms', digits: 1, higher: false },
    { id: 'p99_ms', label: 'P99 ms', digits: 1, higher: false },
  );
  const head = ['<th>Object size</th>'];
  groups.forEach(group => {
    head.push(`<th class="num">${esc(legend(a))}<br>${group.label}</th>`);
    head.push(`<th class="num">${esc(legend(b))}<br>${group.label}</th>`);
    head.push(`<th class="num">Δ ${group.label}</th>`);
    if (ref) head.push(`<th class="num">${esc(legend(ref))}<br>${group.label}</th>`);
  });
  const body = sizes.map(size => {
    const cells = [`<td>${esc(size)}</td>`];
    groups.forEach(group => {
      const va = metricValue(a, op, size, group.id);
      const vb = metricValue(b, op, size, group.id);
      cells.push(`<td class="num">${fmtCell(va, group.digits)}</td>`);
      cells.push(`<td class="num">${fmtCell(vb, group.digits)}</td>`);
      cells.push(deltaCell(va, vb, group.higher));
      if (ref) cells.push(`<td class="num">${fmtCell(metricValue(ref, op, size, group.id), group.digits)}</td>`);
    });
    return `<tr>${cells.join('')}</tr>`;
  }).join('');
  return `<table><thead><tr>${head.join('')}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderTrends() {
  const metric = METRICS.find(m => m.id === document.getElementById('trend-metric').value) || METRICS[0];
  const size = document.getElementById('trend-size').value;
  const op = ops.trends;
  const series = nightlies();
  const values = series.map(r => valueAt(r, op, size, metric.id === 'throughput' ? 'throughput_mib' : metric.id === 'objps' ? 'obj_per_sec' : metric.id));
  const present = values.filter(v => v != null);
  const last = present.length ? present[present.length - 1] : null;
  const first = present.length ? present[0] : null;
  document.getElementById('trend-finding').textContent = last == null
    ? `No nightly ${op.toUpperCase()} ${size} points for this metric.`
    : `${op.toUpperCase()} ${size} ${metric.label} moves from ${fmt(first, 2)} to ${fmt(last, 2)} ${metric.unit} across ${present.length} nightly points.`;
  document.getElementById('trend-title').textContent = `${op.toUpperCase()} ${size} — ${metric.label}`;
  document.getElementById('trend-unit').textContent = metric.unit;
  document.getElementById('trend-meta').textContent = 'Dated nightly runs only. The axis starts at zero. A missing night is a gap, not a zero.';

  if (trendChart) trendChart.destroy();
  trendChart = new Chart(document.getElementById('trend-chart'), {
    type: 'line',
    data: {
      labels: series.map(r => r.date),
      datasets: [lineSet(metric.label, values, SIGNAL)],
    },
    options: chartOptions('Date', `${metric.label}`),
  });

  document.getElementById('trend-table').innerHTML = `<table><thead><tr><th>Date</th><th class="num">${esc(metric.label)}</th><th class="num">Vs previous</th></tr></thead><tbody>${
    series.map((r, i) => {
      const v = values[i];
      const prev = i > 0 ? values[i - 1] : null;
      const d = pct(prev, v);
      const cls = d == null || Math.abs(d) <= 1 ? 'flat' : (d > 0) === metric.higher ? 'up' : 'down';
      const dText = d == null ? '—' : `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 1)}%`;
      return `<tr><td>${esc(r.date)}</td><td class="num">${fmtCell(v, 2)}</td><td class="num ${cls}">${dText}</td></tr>`;
    }).join('')
  }</tbody></table>`;
}

function valueAt(report, op, size, key) {
  const row = rowsOf(report, op).find(r => r.size === size);
  if (!row) return null;
  if (key === 'throughput' || key === 'throughput_mib') return row.throughput_mib;
  if (key === 'objps' || key === 'obj_per_sec') return row.obj_per_sec;
  if (op === 'mixed' && key === 'avg_ms') return row.get_avg_ms;
  return row[key] ?? null;
}

function unionSizes(...lists) {
  const set = new Set();
  lists.forEach(rows => rows.forEach(r => set.add(r.size)));
  return [...set].sort(sizeCompare);
}

function sizeCompare(a, b) {
  return sizeBytes(a) - sizeBytes(b);
}

function sizeBytes(label) {
  const m = String(label).match(/(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB)/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const n = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  const mul = unit === 'kib' ? 1024 : unit === 'mib' ? 1024 ** 2 : 1024 ** 3;
  const c = String(label).match(/(\d+)\s*c\b/i);
  return n * mul + (c ? parseInt(c[1], 10) / 1000 : 0);
}

function legend(r) {
  if (r.kind === 'nightly') return r.date;
  if (r.kind === 'minio') return /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? `${r.date} MinIO` : 'MinIO';
  return r.title.length > 36 ? `${r.title.slice(0, 34)}…` : r.title;
}

function pct(from, to) {
  if (from == null || to == null || from === 0) return null;
  return ((to - from) / from) * 100;
}

function fmt(v, digits) {
  if (v == null || Number.isNaN(v)) return '—';
  return Number(v).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtCell(v, digits) {
  return v == null ? '—' : esc(fmt(v, digits));
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function safeGithub(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'github.com') return null;
    return u.href;
  } catch {
    return null;
  }
}
