/**
 * Cloudflare Worker for trust.rustfs.com:
 * - RFC 9110 Content Negotiation (`Accept: text/markdown`) -> serves clean Markdown mirrors
 * - RFC 8288 Link discovery headers + Content-Signal headers on HTML & Markdown responses
 * - RFC 9727 Content-Type (`application/linkset+json`) on `/.well-known/api-catalog`
 * - Exact UTF-8 `text/markdown` Content-Type & `x-markdown-tokens` on `.md` and `llms*.txt`
 */

export const CONTENT_SIGNAL = 'ai-train=yes, search=yes, ai-input=yes';

export const DISCOVERY_LINK_HEADER = [
  '</llms.txt>; rel="describedby"; type="text/markdown"',
  '</index.md>; rel="alternate"; type="text/markdown"',
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</.well-known/agent-skills/index.json>; rel="https://agentskills.io/rel/index"',
  '</agent/>; rel="alternate"; type="text/html"; title="Agent View"',
].join(', ');

const TAB_TO_MARKDOWN = {
  jepsen: '/jepsen/latest.md',
  performance: '/benchmarks/latest.md',
  benchmarks: '/benchmarks/latest.md',
  s3chaos: '/dst/latest.md',
  dst: '/dst/latest.md',
  autotesting: '/autotesting/latest.md',
  fuzz: '/fuzz/index.md',
};

const PATH_TO_MARKDOWN = {
  '/': '/index.md',
  '/index.html': '/index.md',
  '/benchmarks': '/benchmarks/latest.md',
  '/benchmarks/': '/benchmarks/latest.md',
  '/jepsen': '/jepsen/latest.md',
  '/jepsen/': '/jepsen/latest.md',
  '/dst': '/dst/latest.md',
  '/dst/': '/dst/latest.md',
  '/s3chaos': '/dst/latest.md',
  '/s3chaos/': '/dst/latest.md',
  '/autotesting': '/autotesting/latest.md',
  '/autotesting/': '/autotesting/latest.md',
  '/fuzz': '/fuzz/index.md',
  '/fuzz/': '/fuzz/index.md',
};

function parseQuality(accept, targetType) {
  if (!accept) return 0;
  let best = 0;
  for (const rawPart of accept.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const [media, ...params] = part.split(';').map(s => s.trim().toLowerCase());
    if (media !== targetType) continue;
    let q = 1;
    for (const p of params) {
      if (p.startsWith('q=')) {
        const parsed = parseFloat(p.slice(2));
        if (Number.isFinite(parsed)) q = parsed;
      }
    }
    if (q > best) best = q;
  }
  return best;
}

export function prefersMarkdown(acceptHeader) {
  if (!acceptHeader) return false;
  const mdQ = parseQuality(acceptHeader, 'text/markdown');
  if (mdQ <= 0) return false;
  const htmlQ = parseQuality(acceptHeader, 'text/html');
  return mdQ >= htmlQ;
}

export function resolveMarkdownTarget(url) {
  const tab = (url.searchParams.get('tab') || '').trim().toLowerCase();
  if (url.pathname === '/' && tab && TAB_TO_MARKDOWN[tab]) {
    return TAB_TO_MARKDOWN[tab];
  }
  return PATH_TO_MARKDOWN[url.pathname] || null;
}

function estimateTokens(bytes) {
  return String(Math.max(1, Math.ceil(bytes / 4)));
}

async function decorateMarkdownResponse(assetResp, canonicalPath) {
  const body = await assetResp.arrayBuffer();
  const headers = new Headers(assetResp.headers);
  headers.set('Content-Type', 'text/markdown; charset=utf-8');
  headers.set('Vary', 'Accept');
  headers.set('Content-Signal', CONTENT_SIGNAL);
  headers.set('x-markdown-tokens', estimateTokens(body.byteLength));
  headers.set('Link', DISCOVERY_LINK_HEADER);
  if (canonicalPath) {
    headers.set('Content-Location', canonicalPath);
  }
  return new Response(body, { status: assetResp.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method;

    // 1. Canonical redirect /agent -> /agent/ preserving query string (?from=...)
    if (url.pathname === '/agent') {
      const target = new URL('/agent/' + url.search, url.origin);
      return new Response(null, {
        status: 301,
        headers: { Location: target.toString() },
      });
    }

    // 2. RFC 9727 API Catalog MIME type
    if (url.pathname === '/.well-known/api-catalog') {
      const asset = await env.ASSETS.fetch(request);
      if (!asset.ok) return asset;
      const headers = new Headers(asset.headers);
      headers.set('Content-Type', 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"');
      headers.set('Content-Signal', CONTENT_SIGNAL);
      return new Response(asset.body, { status: asset.status, headers });
    }

    // 3. Direct Markdown & llms*.txt requests
    if (
      url.pathname === '/llms.txt' ||
      url.pathname === '/llms-full.txt' ||
      url.pathname.endsWith('.md')
    ) {
      const asset = await env.ASSETS.fetch(request);
      if (!asset.ok) return asset;
      return decorateMarkdownResponse(asset, url.pathname);
    }

    // 4. RFC 9110 Content Negotiation (`Accept: text/markdown`)
    if ((method === 'GET' || method === 'HEAD') && prefersMarkdown(request.headers.get('Accept'))) {
      const mdPath = resolveMarkdownTarget(url);
      if (mdPath) {
        const mdUrl = new URL(mdPath, url.origin);
        const mdResp = await env.ASSETS.fetch(new Request(mdUrl.toString(), { method }));
        if (mdResp.ok) {
          return decorateMarkdownResponse(mdResp, mdPath);
        }
      }
    }

    // 5. Default asset response + RFC 8288 discovery headers on HTML pages
    const response = await env.ASSETS.fetch(request);
    const contentType = (response.headers.get('Content-Type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      const headers = new Headers(response.headers);
      headers.set('Vary', 'Accept');
      headers.set('Content-Signal', CONTENT_SIGNAL);
      headers.set('Link', DISCOVERY_LINK_HEADER);
      return new Response(response.body, { status: response.status, headers });
    }

    return response;
  },
};
