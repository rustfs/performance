/* Language registry, auto-detection, persistence, RTL switching, and string interpolation. */
(function (root) {
  'use strict';

  const SUPPORTED_LANGS = ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'ar'];
  const STORAGE_KEY = 'rfs-lang';

  function getPacks() {
    return root.RUSTFS_I18N || {};
  }

  function normalizeLang(raw) {
    if (!raw) return null;
    const lower = String(raw).trim().toLowerCase();
    if (SUPPORTED_LANGS.includes(lower)) return lower;
    const prefix = lower.split(/[-_]/)[0];
    if (SUPPORTED_LANGS.includes(prefix)) return prefix;
    return null;
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = normalizeLang(params.get('lang'));
      if (fromUrl) return fromUrl;
    } catch { /* ignore */ }
    try {
      const fromHash = location.hash.match(/[?&]lang=([a-zA-Z-]+)/);
      if (fromHash) {
        const norm = normalizeLang(fromHash[1]);
        if (norm) return norm;
      }
    } catch { /* ignore */ }
    try {
      const saved = normalizeLang(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch { /* ignore */ }
    try {
      const prefs = Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language];
      for (const candidate of prefs) {
        const norm = normalizeLang(candidate);
        if (norm) return norm;
      }
    } catch { /* ignore */ }
    return 'en';
  }

  let currentLang = 'en';

  function lookup(obj, pathStr) {
    if (!obj || !pathStr) return undefined;
    const parts = pathStr.split('.');
    let cur = obj;
    for (const part of parts) {
      if (cur == null || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = cur[part];
    }
    return cur;
  }

  function interpolate(str, vars) {
    if (typeof str !== 'string' || !vars) return str;
    return str.replace(/\{(\w+)\}/g, (_, key) => (vars[key] == null ? '' : String(vars[key])));
  }

  function t(key, vars) {
    const packs = getPacks();
    const pack = packs[currentLang] || packs.en || {};
    let val = lookup(pack, key);
    if (val === undefined && currentLang !== 'en') {
      val = lookup(packs.en, key);
    }
    if (val === undefined) return key;
    if (typeof val === 'string') return interpolate(val, vars);
    return val;
  }

  function getLocale() {
    const packs = getPacks();
    return packs[currentLang] || packs.en || { code: 'en', htmlLang: 'en', dir: 'ltr', nativeName: 'English', shortCode: 'EN' };
  }

  function applyDocumentLang(code) {
    const packs = getPacks();
    const pack = packs[code] || packs.en;
    if (!pack || typeof document === 'undefined') return;
    document.documentElement.lang = pack.htmlLang || code;
    document.documentElement.dir = pack.dir || 'ltr';
    document.documentElement.dataset.lang = code;
  }

  function setLang(raw, { persist = true } = {}) {
    const norm = normalizeLang(raw) || 'en';
    currentLang = norm;
    applyDocumentLang(norm);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, norm); } catch { /* private mode */ }
    }
    return currentLang;
  }

  function initLang() {
    return setLang(detectInitialLang(), { persist: false });
  }

  function listLocales() {
    const packs = getPacks();
    return SUPPORTED_LANGS.map(code => {
      const p = packs[code];
      return {
        code,
        nativeName: p ? p.nativeName : code,
        shortCode: p ? p.shortCode : code.toUpperCase(),
        dir: p ? p.dir : 'ltr',
      };
    });
  }

  const api = {
    SUPPORTED_LANGS,
    normalizeLang,
    detectInitialLang,
    initLang,
    setLang,
    getLang: () => currentLang,
    getLocale,
    listLocales,
    t,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.RFS_I18N = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
