import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateDictionaries, renderClientBlock, buildLocale } from '../scripts/build-locale.js';

const CLIENT_TEMPLATE = [
  'window.__ModuleLoader__.load({',
  '  factory() {',
  '    // <ui-locales generated marker>',
  '    // </ui-locales>',
  '  },',
  '});',
  '',
].join('\n');

function makeFixture(zh, en, client = CLIENT_TEMPLATE) {
  const root = mkdtempSync(join(tmpdir(), 'strata-locale-'));
  mkdirSync(join(root, 'locale'), { recursive: true });
  writeFileSync(join(root, 'client.js'), client);
  const localeFile = (ui) => JSON.stringify({
    meta: { title: 't', description: 'd', detail: 'docs/DETAIL.md' },
    ui,
  });
  writeFileSync(join(root, 'locale', 'zh.json'), localeFile(zh));
  writeFileSync(join(root, 'locale', 'en.json'), localeFile(en));
  return root;
}

const cleanup = [];
function trackFixture(root) {
  cleanup.push(root);
  return root;
}
process.on('exit', () => {
  for (const dir of cleanup) rmSync(dir, { recursive: true, force: true });
});

describe('validateDictionaries', () => {
  test('returns the key count for matching dictionaries', () => {
    assert.equal(validateDictionaries({ a: '甲', b: '乙' }, { a: 'one', b: 'two' }), 2);
  });

  test('rejects key-set mismatches in both directions', () => {
    assert.throws(
      () => validateDictionaries({ a: 'x', onlyZh: 'y' }, { a: 'x' }),
      /zh only: \["onlyZh"\]/,
    );
    assert.throws(
      () => validateDictionaries({ a: 'x' }, { a: 'x', onlyEn: 'y' }),
      /en only: \["onlyEn"\]/,
    );
  });

  test('rejects empty dictionaries and non-string or blank values', () => {
    assert.throws(() => validateDictionaries({}, {}), /empty/);
    assert.throws(() => validateDictionaries({ a: 42 }, { a: 'x' }), /must be a non-empty string/);
    assert.throws(() => validateDictionaries({ a: '  ' }, { a: 'x' }), /must be a non-empty string/);
  });
});

describe('renderClientBlock', () => {
  const zh = { hello: '你好' };
  const en = { hello: 'Hello' };

  test('inserts the dictionaries between the markers, keeping the rest', () => {
    const out = renderClientBlock(CLIENT_TEMPLATE, zh, en);
    assert.ok(out.startsWith('window.__ModuleLoader__.load({'));
    assert.ok(out.includes('const zh = {'));
    assert.ok(out.includes('"你好"'));
    assert.ok(out.includes('const en = {'));
    assert.ok(out.includes('"Hello"'));
    assert.ok(out.includes('    // </ui-locales>'));
    assert.ok(out.endsWith('});\n'));
  });

  test('is idempotent', () => {
    const once = renderClientBlock(CLIENT_TEMPLATE, zh, en);
    const twice = renderClientBlock(once, zh, en);
    assert.equal(once, twice);
  });

  test('replaces previously embedded dictionaries', () => {
    const once = renderClientBlock(CLIENT_TEMPLATE, zh, en);
    const updated = renderClientBlock(once, { hello: '重生成' }, en);
    assert.ok(updated.includes('重生成'));
    assert.ok(!updated.includes('你好'));
  });

  test('throws when the markers are missing', () => {
    assert.throws(
      () => renderClientBlock('no markers here', zh, en),
      /missing the ui-locales markers/,
    );
  });
});

describe('buildLocale', () => {
  test('writes the regenerated client.js from fixture files', () => {
    const root = trackFixture(makeFixture({ a: '甲' }, { a: 'one' }));
    assert.equal(buildLocale(root), 1);
    const out = readFileSync(join(root, 'client.js'), 'utf8');
    assert.ok(out.includes('"甲"'));
    assert.ok(out.includes('"one"'));
  });

  test('leaves client.js untouched on invalid dictionaries', () => {
    const root = trackFixture(makeFixture({ a: '甲', b: '乙' }, { a: 'one' }));
    const before = readFileSync(join(root, 'client.js'), 'utf8');
    assert.throws(() => buildLocale(root), /key mismatch/);
    assert.equal(readFileSync(join(root, 'client.js'), 'utf8'), before);
  });

  test('throws when client.js lacks the markers', () => {
    const root = trackFixture(makeFixture({ a: '甲' }, { a: 'one' }, 'plain file\n'));
    assert.throws(() => buildLocale(root), /missing the ui-locales markers/);
  });

  test('throws when the locale file lacks the ui dictionary', () => {
    const root = trackFixture(mkdtempSync(join(tmpdir(), 'strata-locale-')));
    mkdirSync(join(root, 'locale'), { recursive: true });
    writeFileSync(join(root, 'client.js'), CLIENT_TEMPLATE);
    writeFileSync(join(root, 'locale', 'zh.json'), JSON.stringify({ meta: {} }));
    writeFileSync(join(root, 'locale', 'en.json'), JSON.stringify({ meta: {} }));
    assert.throws(() => buildLocale(root), /missing the ui dictionary/);
  });
});
