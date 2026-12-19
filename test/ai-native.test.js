const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');

test('generated AI-Native artifacts exist, are valid, and have verified SHA-256 skill digest', () => {
  const requiredFiles = [
    'llms.txt',
    'llms-full.txt',
    'index.md',
    'benchmarks/latest.md',
    'jepsen/latest.md',
    'dst/latest.md',
    'autotesting/latest.md',
    'fuzz/index.md',
    'api/v1/summary.json',
    '.well-known/agent-skills/index.json',
    '.well-known/agent-skills/rustfs-trust-verify/SKILL.md',
    '.well-known/api-catalog',
    '.well-known/agent-card.json',
    'robots.txt',
    'sitemap.xml',
    'agent/index.html',
    'agent/agent.js',
  ];

  for (const rel of requiredFiles) {
    const full = path.join(SRC, rel);
    assert.ok(fs.existsSync(full), `missing generated AI artifact: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `empty generated AI artifact: ${rel}`);
  }

  // Verify SHA-256 digest in .well-known/agent-skills/index.json matches SKILL.md
  const skillsIndex = JSON.parse(fs.readFileSync(path.join(SRC, '.well-known/agent-skills/index.json'), 'utf8'));
  assert.equal(skillsIndex.$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  assert.equal(skillsIndex.skills.length, 1);
  const skillMd = fs.readFileSync(path.join(SRC, '.well-known/agent-skills/rustfs-trust-verify/SKILL.md'), 'utf8');
  const expectedDigest = 'sha256:' + crypto.createHash('sha256').update(skillMd, 'utf8').digest('hex');
  assert.equal(skillsIndex.skills[0].digest, expectedDigest);

  // Verify RFC 9727 api-catalog JSON structure
  const catalog = JSON.parse(fs.readFileSync(path.join(SRC, '.well-known/api-catalog'), 'utf8'));
  assert.ok(Array.isArray(catalog.linkset) && catalog.linkset.length >= 3);

  // Verify summary.json structure
  const summary = JSON.parse(fs.readFileSync(path.join(SRC, 'api/v1/summary.json'), 'utf8'));
  assert.equal(summary.site, 'https://trust.rustfs.com');
  assert.equal(summary.counts.fuzz_targets, 33);
  assert.ok(summary.counts.benchmark_reports > 0);

  // Verify robots.txt welcomes AI crawlers and declares Content-Signal
  const robots = fs.readFileSync(path.join(SRC, 'robots.txt'), 'utf8');
  assert.match(robots, /Content-Signal:\s*search=yes, ai-input=yes, ai-train=yes/);
  assert.match(robots, /User-Agent:\s*GPTBot/);
  assert.match(robots, /User-Agent:\s*ClaudeBot/);
  assert.match(robots, /User-Agent:\s*PerplexityBot/);
  assert.match(robots, /Sitemap:\s*https:\/\/trust\.rustfs\.com\/sitemap\.xml/);
});

test('Cloudflare Worker negotiates Accept: text/markdown, Link headers, and RFC 9727 api-catalog', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'worker/index.mjs')).href);
  const worker = mod.default;

  const assets = new Map([
    ['/', { body: '<html><body>Trust</body></html>', type: 'text/html; charset=utf-8' }],
    ['/index.md', { body: '# RustFS Trust Center\n', type: 'text/plain' }],
    ['/benchmarks/latest.md', { body: '# Benchmarks\n', type: 'text/plain' }],
    ['/llms.txt', { body: '# RustFS Trust Center\n', type: 'text/plain' }],
    ['/.well-known/api-catalog', { body: '{"linkset":[]}', type: 'application/octet-stream' }],
  ]);

  const env = {
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        const item = assets.get(u.pathname);
        if (!item) return new Response('Not Found', { status: 404 });
        return new Response(req.method === 'HEAD' ? null : item.body, {
          status: 200,
          headers: { 'Content-Type': item.type },
        });
      },
    },
  };

  // 1. Accept: text/markdown on / -> serves /index.md
  const mdRoot = await worker.fetch(
    new Request('https://trust.rustfs.com/', { headers: { Accept: 'text/markdown' } }),
    env,
  );
  assert.equal(mdRoot.status, 200);
  assert.equal(mdRoot.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(mdRoot.headers.get('Vary'), 'Accept');
  assert.equal(mdRoot.headers.get('Content-Signal'), 'ai-train=yes, search=yes, ai-input=yes');
  assert.equal(mdRoot.headers.get('Content-Location'), '/index.md');
  assert.ok(Number(mdRoot.headers.get('x-markdown-tokens')) > 0);
  assert.match(mdRoot.headers.get('Link') || '', /rel="api-catalog"/);
  assert.equal(await mdRoot.text(), '# RustFS Trust Center\n');

  // 2. Accept: text/markdown on /?tab=performance -> serves /benchmarks/latest.md
  const mdPerf = await worker.fetch(
    new Request('https://trust.rustfs.com/?tab=performance', { headers: { Accept: 'text/markdown, text/html;q=0.8' } }),
    env,
  );
  assert.equal(mdPerf.status, 200);
  assert.equal(mdPerf.headers.get('Content-Location'), '/benchmarks/latest.md');
  assert.equal(await mdPerf.text(), '# Benchmarks\n');

  // 3. Human browser Accept: text/html -> serves HTML with RFC 8288 Link & Vary: Accept
  const htmlRoot = await worker.fetch(
    new Request('https://trust.rustfs.com/', { headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' } }),
    env,
  );
  assert.equal(htmlRoot.status, 200);
  assert.match(htmlRoot.headers.get('Content-Type') || '', /text\/html/);
  assert.equal(htmlRoot.headers.get('Vary'), 'Accept');
  assert.match(htmlRoot.headers.get('Link') || '', /rel="describedby"/);
  assert.equal(await htmlRoot.text(), '<html><body>Trust</body></html>');

  // 4. /.well-known/api-catalog -> RFC 9727 linkset+json MIME type
  const catResp = await worker.fetch(new Request('https://trust.rustfs.com/.well-known/api-catalog'), env);
  assert.equal(catResp.status, 200);
  assert.equal(
    catResp.headers.get('Content-Type'),
    'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  );

  // 5. /agent?from=... -> 301 canonical redirect to /agent/?from=...
  const redir = await worker.fetch(new Request('https://trust.rustfs.com/agent?from=%2F%23jepsen'), env);
  assert.equal(redir.status, 301);
  assert.equal(redir.headers.get('Location'), 'https://trust.rustfs.com/agent/?from=%2F%23jepsen');
});
