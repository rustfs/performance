const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const LANGS = ['en', 'fr', 'zh', 'de', 'ja', 'ko', 'es', 'ar'];
const i18nIndex = require(path.join(__dirname, '..', 'src', 'i18n', 'index.js'));

function loadPack(code) {
  return require(path.join(__dirname, '..', 'src', 'i18n', `${code}.js`));
}

function collectLeaves(obj, prefix = '') {
  const out = {};
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      Object.assign(out, collectLeaves(item, `${prefix}[${idx}]`));
    });
    return out;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      Object.assign(out, collectLeaves(v, next));
    }
    return out;
  }
  out[prefix] = obj;
  return out;
}

function placeholdersOf(str) {
  return [...String(str).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
}

test('all 8 language packs exist and match English keys and placeholders 100%', () => {
  const en = loadPack('en');
  const enLeaves = collectLeaves(en);
  const enKeys = Object.keys(enLeaves).sort();
  assert.ok(enKeys.length > 100, 'expected full canonical schema');

  for (const code of LANGS) {
    const pack = loadPack(code);
    assert.equal(pack.code, code, `${code}: pack.code mismatch`);
    assert.equal(pack.dir, code === 'ar' ? 'rtl' : 'ltr', `${code}: unexpected dir`);

    const leaves = collectLeaves(pack);
    const keys = Object.keys(leaves).sort();
    assert.deepEqual(keys, enKeys, `${code}: key mismatch against en.js`);

    const optionalSingle = new Set(['perf.nightSingle']);
    for (const key of enKeys) {
      assert.equal(typeof leaves[key], 'string', `${code}.${key} must be string`);
      assert.ok(leaves[key].trim().length > 0, `${code}.${key} must not be empty`);
      const actualPh = placeholdersOf(leaves[key]);
      const expectedPh = placeholdersOf(enLeaves[key]);
      if (optionalSingle.has(key) && actualPh.length === 0) continue;
      assert.deepEqual(
        actualPh,
        expectedPh,
        `${code}.${key}: placeholder mismatch (expected ${expectedPh}, got ${actualPh})`,
      );
    }
  }
  assert.deepEqual(i18nIndex.SUPPORTED_LANGS, LANGS, 'language selector order must match en, fr, zh, de, ja, ko, es, ar');
  assert.equal(loadPack('zh').nativeName, '中文', 'zh nativeName must be 中文');
});
