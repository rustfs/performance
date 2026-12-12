#!/usr/bin/env node
/**
 * Fail if published text still carries lab hostnames, addresses, or credentials.
 * Patterns are assembled so this file does not itself contain the forbidden strings.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const patterns = [
  { name: 'ipv4', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/ },
  { name: 'lab-node', re: new RegExp(['rustfs', 'node'].join('-'), 'i') },
  { name: 'lab-admin', re: new RegExp(['minio', 'admin'].join(''), 'i') },
  { name: 'lab-account', re: new RegExp('rustfs@', 'i') },
  { name: 'root-path', re: /\/root\// },
  { name: 'secret-assign', re: /ACCESS_KEY|SECRET_KEY|PASSWORD\s*=/ },
  { name: 'jump-host', re: new RegExp(['jump', 'box'].join(''), 'i') },
  { name: 'vm-id', re: /\bvm\d{3}\b/i },
  { name: 'private-key', re: /PRIVATE KEY/ },
  { name: 'redaction-marker', re: /\[(?:path|credential|address) omitted\]/ },
];

const files = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === 'vendor' || name === 'fonts' || name === '.git') continue;
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/\.(md|js|json|html|css|yml|yaml)$/.test(name)) files.push(full);
  }
}
walk(root);

let failed = 0;
for (const file of files) {
  const rel = path.relative(root, file);
  // Benchmark markdown is maintainer-authored input. The generated index
  // copies fields from it. Scan the site and workflow source only.
  if (rel === 'src/reports.json' || rel.startsWith(`reports${path.sep}`)) continue;
  if (file.endsWith(path.join('scripts', 'check-reports.js'))) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const { name, re } of patterns) {
    if (re.test(text)) {
      console.error(`${path.relative(root, file)}: matched ${name}`);
      failed += 1;
    }
  }
}

const reportsDir = path.join(root, 'reports');
if (fs.existsSync(reportsDir)) {
  const cjk = /[\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF\u3000-\u303F\uFF00-\uFFEF]/;
  function checkMarkdown(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) checkMarkdown(full);
      if (!name.endsWith('.md')) continue;
      const text = fs.readFileSync(full, 'utf8');
      if (cjk.test(text)) {
        console.error(`${path.relative(root, full)}: report markdown must be English (CJK character found)`);
        failed += 1;
      }
    }
  }
  checkMarkdown(reportsDir);
}

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log(`checked ${files.length} files`);
