#!/usr/bin/env node
/**
 * Guard the RustFS design system rules (design.rustfs.com, DESIGN.md) in the site source.
 * Runs in `npm test`. Each failure names the rule, the file and the line.
 * The rules themselves are documented in AGENTS.md under "Design system".
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src');

/* Every colour must come from the RustFS token scales (tokens.css v1.0). */
const PALETTE = new Set([
  // blue
  '#F1F6FE', '#E0ECFE', '#C3DBFE', '#96BFFF', '#5C99FF', '#0062FF', '#014FDD', '#043EB5', '#062F8C', '#072163', '#051540',
  // oxide
  '#FEF5EE', '#FFE8D9', '#FFD2B7', '#FEB38D', '#FE8F5D', '#FF5E14', '#D9480F', '#B33A10', '#8D2E12', '#692311', '#47180D',
  // neutral
  '#FFFFFF', '#FAFBFD', '#F4F6F9', '#EAEDF2', '#DCE0E6', '#C4C9D2', '#9AA0AC', '#757C88', '#5A616D', '#424853',
  '#2B313A', '#1E232B', '#13171E', '#0B0E14', '#06070B',
  // status and chart
  '#02A855', '#037E3F', '#F7AE0C', '#A06604', '#FF6B78', '#E42E41', '#C51B32', '#00AEAE', '#7D5BE6', '#61C3F9',
  // syntax string
  '#6BDFCA',
]);

const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'vendor') continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
})(src);

const failures = [];
const fail = (file, line, rule, detail) => failures.push(`${path.relative(root, file)}:${line}  ${rule}: ${detail}`);
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const read = f => fs.readFileSync(f, 'utf8');

const css = files.filter(f => f.endsWith('.css'));
const js = files.filter(f => f.endsWith('.js'));
const html = files.filter(f => f.endsWith('.html'));

// 1. Palette only.
for (const file of [...css, ...js, ...html]) {
  const text = read(file);
  for (const m of text.matchAll(/#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?\b/g)) {
    const base = m[0].slice(0, 7).toUpperCase();
    if (!PALETTE.has(base)) fail(file, lineOf(text, m.index), 'palette', `${m[0]} is not a RustFS token colour`);
  }
  // No short hex either: it hides off-palette colours.
  for (const m of text.matchAll(/(?<![&\w])#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])/g)) {
    if (file.endsWith('.css')) fail(file, lineOf(text, m.index), 'palette', `${m[0]}: write the full token hex`);
  }
}

// 2. Square, flat: no radius, no gradients, no glows or blur.
const forbidden = [
  { re: /border-radius\s*:(?!\s*0(?:px)?\s*[;}!])[^;}]+/g, rule: 'square', what: 'non-zero border-radius' },
  { re: /\b(?:linear|radial|conic)-gradient\s*\(/g, rule: 'flat', what: 'gradient' },
  { re: /text-shadow\s*:/g, rule: 'flat', what: 'text-shadow' },
  { re: /backdrop-filter\s*:|filter\s*:\s*[^;]*(?:blur|drop-shadow)\(/g, rule: 'flat', what: 'blur or drop-shadow' },
  { re: /box-shadow\s*:(?!\s*(?:var\(--overlay-shadow\)|inset\b|none\b))[^;}]+/g, rule: 'flat', what: 'box-shadow outside overlays (use var(--overlay-shadow) or an inset rule)' },
];
for (const file of [...css, ...html]) {
  const text = read(file);
  for (const { re, rule, what } of forbidden) {
    for (const m of text.matchAll(re)) fail(file, lineOf(text, m.index), rule, `${what}: ${m[0].trim()}`);
  }
}
for (const file of js) {
  const text = read(file);
  const checks = [
    { re: /(?:borderRadius|cornerRadius)\s*:(?!\s*0\b)/g, rule: 'square', what: 'rounded chart element' },
    { re: /create(?:Linear|Radial|Conic)Gradient/g, rule: 'flat', what: 'canvas gradient' },
    { re: /type\s*:\s*['"](?:pie|doughnut|polarArea|radar|bubble)['"]/g, rule: 'charts', what: 'pie, doughnut, radar or bubble chart' },
    { re: /type\s*:\s*['"]logarithmic['"]/g, rule: 'charts', what: 'logarithmic axis (bars must start at zero)' },
    { re: /beginAtZero\s*:\s*false/g, rule: 'charts', what: 'axis that does not start at zero' },
    { re: /pointStyle\s*:\s*['"](?:circle|cross|star|triangle|rectRounded|dash|line)['"]/g, rule: 'charts', what: 'non-square marker' },
    { re: /Archivo/g, rule: 'numerals', what: 'Archivo in script output (numbers use Geist Mono)' },
    { re: /#FF5E14|--parity|oxide/gi, rule: 'oxide', what: 'Oxide in charts or UI script (Oxide is the footer stripe only)' },
  ];
  for (const { re, rule, what } of checks) {
    for (const m of text.matchAll(re)) fail(file, lineOf(text, m.index), rule, `${what}: ${m[0]}`);
  }
  if (/new Chart\(/.test(text) && !/beginAtZero\s*:\s*true/.test(text)) {
    fail(file, 1, 'charts', 'charts must set beginAtZero: true');
  }
}

// MinIO keeps its Teal identity colour; it is never Signal Blue and never washed-out grey.
const appJs = path.join(src, 'app.js');
if (fs.existsSync(appJs)) {
  const text = read(appJs);
  if (!/minio:\s*'#00AEAE'/.test(text)) fail(appJs, 1, 'identity', "theme() must define minio: '#00AEAE' (Teal, chart-3)");
  for (const m of text.matchAll(/minio\s*\?\s*t\.(\w+)/g)) {
    if (!/^(minio|tealTones)$/.test(m[1])) fail(appJs, lineOf(text, m.index), 'identity', `MinIO drawn with t.${m[1]}; use t.minio or t.tealTones`);
  }
}

// 3. Numbers are set in Geist Mono; Archivo is for headlines only.
const style = path.join(src, 'style.css');
if (fs.existsSync(style)) {
  const text = read(style);
  if (!/--font-num\s*:\s*var\(--font-mono\)/.test(text)) {
    fail(style, 1, 'numerals', '--font-num must be var(--font-mono) (Geist Mono)');
  }
  if (!/--font-mono\s*:\s*"Geist Mono"/.test(text)) fail(style, 1, 'numerals', '--font-mono must start with "Geist Mono"');
  // Rules that print numbers must use the numeral token.
  for (const sel of ['.tile-value b', 'td.num']) {
    const re = new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`);
    const block = text.match(re);
    if (!block || !/font-family\s*:\s*var\(--font-num\)/.test(block[1])) {
      fail(style, 1, 'numerals', `${sel} must set font-family: var(--font-num)`);
    }
  }
  // The display face only appears in heading rules.
  for (const m of text.matchAll(/([^{}]+)\{[^}]*font-family\s*:\s*var\(--font-display\)[^}]*\}/g)) {
    const selector = m[1].trim().split('\n').pop().trim();
    if (!/^(?:h1|h2)\b/.test(selector)) fail(style, lineOf(text, m.index), 'numerals', `Archivo (--font-display) used outside headings: ${selector}`);
  }
}

// 4. Fonts: variable WOFF2 only.
const fontsDir = path.join(src, 'fonts');
for (const name of fs.readdirSync(fontsDir)) {
  if (/\.(ttf|otf|woff)$/i.test(name)) fail(path.join(fontsDir, name), 1, 'fonts', 'ship variable WOFF2 files only');
}
const fontsCss = read(path.join(fontsDir, 'fonts.css'));
for (const fam of ['Archivo', 'Geist', 'Geist Mono']) {
  if (!new RegExp(`font-family:\\s*"${fam}"`).test(fontsCss)) fail(path.join(fontsDir, 'fonts.css'), 1, 'fonts', `missing @font-face for ${fam}`);
}

// 5. Logo files are the official SVGs; the site never retypes the wordmark.
for (const file of html) {
  const text = read(file);
  if (/>\s*RUSTFS\s*</.test(text)) fail(file, lineOf(text, text.search(/>\s*RUSTFS\s*</)), 'logo', 'wordmark typed as text; use the SVG');
}

// 6. Sample data from `npm run fixture` must never ship.
const index = path.join(src, 'reports.json');
if (fs.existsSync(index) && /\(sample data\)/.test(read(index))) {
  fail(index, 1, 'data', 'src/reports.json holds fixture data; run `npm run build` before committing');
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} design check(s) failed. See AGENTS.md › Design system.`);
  process.exit(1);
}
console.log(`design checks passed (${css.length + js.length + html.length} files)`);
