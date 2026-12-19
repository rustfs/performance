/* Interactive Agent Mode reader for trust.rustfs.com/agent/ */
'use strict';

(function () {
  const ORIGIN = 'https://trust.rustfs.com';
  const $ = id => document.getElementById(id);

  function sanitizeFrom(raw) {
    if (!raw) return '/';
    const trimmed = String(raw).trim();
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
    return '/';
  }

  function inferInitialDoc(fromPath) {
    const lower = fromPath.toLowerCase();
    if (lower.includes('performance') || lower.includes('benchmark') || lower.includes('compare') || lower.includes('trends')) {
      return '/benchmarks/latest.md';
    }
    if (lower.includes('jepsen')) return '/jepsen/latest.md';
    if (lower.includes('s3chaos') || lower.includes('dst')) return '/dst/latest.md';
    if (lower.includes('autotesting')) return '/autotesting/latest.md';
    if (lower.includes('fuzz')) return '/fuzz/index.md';
    return '/index.md';
  }

  function toRelativeAsset(docPath) {
    return '..' + docPath;
  }

  function flashButton(btn, doneText) {
    if (!btn) return;
    const label = btn.querySelector('.code-copy-label') || btn;
    const prev = label.textContent;
    btn.classList.add('copied');
    label.textContent = doneText || 'Copied';
    setTimeout(() => {
      btn.classList.remove('copied');
      label.textContent = prev;
    }, 1500);
  }

  async function copyText(text, btn, doneText) {
    try {
      await navigator.clipboard.writeText(text);
      flashButton(btn, doneText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      ta.remove();
      flashButton(btn, doneText);
    }
  }

  let activeDoc = '/index.md';
  let activeContent = '';

  async function loadDoc(docPath) {
    activeDoc = docPath;
    const tabs = document.querySelectorAll('#agent-doc-tabs [role="tab"]');
    tabs.forEach(tab => {
      const selected = tab.dataset.doc === docPath;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    });

    $('viewer-path').textContent = ORIGIN + docPath;
    $('btn-open-raw').href = toRelativeAsset(docPath);
    $('viewer-content').textContent = 'Loading ' + docPath + '...';

    try {
      const res = await fetch(toRelativeAsset(docPath));
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      activeContent = text;
      $('viewer-content').textContent = text;
      const bytes = new TextEncoder().encode(text).length;
      const tokens = Math.max(1, Math.ceil(bytes / 4));
      $('stat-mime').textContent = docPath.endsWith('.json') ? 'application/json' : 'text/markdown';
      $('stat-bytes').textContent = bytes.toLocaleString('en-US') + ' bytes';
      $('stat-tokens').textContent = '~' + tokens.toLocaleString('en-US') + ' tokens';
    } catch (err) {
      activeContent = '';
      $('viewer-content').textContent = 'Could not load ' + docPath + ' (' + err.message + '). Run `npm run build` to generate AI artifacts.';
    }
  }

  function initTheme() {
    const root = document.documentElement;
    const toggle = $('agent-theme-toggle');
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = mode => {
      root.dataset.theme = mode;
      root.classList.toggle('dark', mode === 'dark' || (mode === 'system' && media.matches));
    };
    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = root.classList.contains('dark') ? 'light' : 'dark';
        try { localStorage.setItem('rfs-theme', next); } catch { /* ignore */ }
        apply(next);
      });
    }
  }

  function init() {
    initTheme();
    const params = new URLSearchParams(window.location.search);
    const from = sanitizeFrom(params.get('from'));
    const lang = params.get('lang');
    const humanHref = '..' + from + (lang && !from.includes('lang=') ? (from.includes('?') ? '&' : '?') + 'lang=' + encodeURIComponent(lang) : '');

    $('agent-from-label').textContent = from;
    $('switch-human-link').href = humanHref;
    $('back-human-btn').href = humanHref;

    document.querySelectorAll('#agent-doc-tabs [role="tab"]').forEach(tab => {
      tab.addEventListener('click', () => loadDoc(tab.dataset.doc));
    });

    $('btn-copy-doc').addEventListener('click', () => copyText(activeContent, $('btn-copy-doc'), 'Copied'));
    $('viewer-copy-btn').addEventListener('click', () => copyText(activeContent, $('viewer-copy-btn'), 'Copied'));
    $('btn-copy-prompt').addEventListener('click', () => {
      const prompt = 'Read and analyze the official RustFS Trust Center verification data at ' + ORIGIN + activeDoc + ' (index: ' + ORIGIN + '/llms.txt). Cite exact dates, report IDs, object sizes, and units.';
      copyText(prompt, $('btn-copy-prompt'), 'Prompt Copied');
    });
    $('btn-copy-curl').addEventListener('click', () => {
      const cmd = activeDoc === '/index.md'
        ? 'curl -H "Accept: text/markdown" ' + ORIGIN + '/'
        : 'curl -s ' + ORIGIN + activeDoc;
      copyText(cmd, $('btn-copy-curl'), 'curl Copied');
    });
    $('cli-copy-btn').addEventListener('click', () => {
      const raw = [
        'curl -H "Accept: text/markdown" https://trust.rustfs.com/',
        'curl -H "Accept: text/markdown" "https://trust.rustfs.com/?tab=performance"',
        'curl -s https://trust.rustfs.com/llms.txt',
        'curl -s https://trust.rustfs.com/api/v1/summary.json | jq .',
      ].join('\n');
      copyText(raw, $('cli-copy-btn'), 'Copied');
    });

    const explicitDoc = params.get('doc');
    const initialDoc = explicitDoc && explicitDoc.startsWith('/') ? explicitDoc : inferInitialDoc(from);
    loadDoc(initialDoc);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
