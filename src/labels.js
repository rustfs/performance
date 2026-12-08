/* Short names for reports. One helper for selects, headings, legends, tooltips and tables.
   Nightly runs are the date. Releases are Release- plus the version. MinIO is MinIO Baseline. */
'use strict';

function isIsoDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }

function releaseVersion(report) {
  const blob = `${report.title || ''}\n${report.software || ''}\n${report.version || ''}`;
  const match = blob.match(/Release\s+(\d+\.\d+(?:[.\-][\w-]+)*)/i)
    || blob.match(/\brustfs\s+(\d+\.\d+(?:[.\-][\w-]+)*)/i);
  return match ? match[1] : '';
}

function releaseName(report) {
  const id = String(report.id || '').replace(/\.md$/, '');
  const version = releaseVersion(report);
  const derived = version ? `Release-${version.replace(/\./g, '-')}` : '';
  if (id.startsWith('Release')) {
    if (derived && derived !== id && derived.startsWith(id)) return derived;
    return id;
  }
  return derived || id;
}

function shortLabel(report) {
  if (!report) return '';
  if (report.kind === 'minio') return 'MinIO Baseline';
  if (report.kind === 'nightly') {
    return isIsoDate(report.date) ? report.date : String(report.id || '').replace(/\.md$/, '');
  }
  return releaseName(report);
}

/* Chart legend and tooltip text. A and B keep their letter; the reference is the short name. */
function seriesLegend(report, role) {
  const name = shortLabel(report);
  if (!name) return '';
  if (!role || role === 'ref') return name;
  return `${role} · ${name}`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { shortLabel, seriesLegend, releaseVersion, releaseName };
}
