import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const readText = (rel) => readFileSync(join(root, rel), 'utf8');

const zh = readJson('locale/zh.json').ui;
const en = readJson('locale/en.json').ui;

describe('UI locale dictionaries', () => {
  test('key sets are identical across zh and en', () => {
    const zk = Object.keys(zh).sort();
    const ek = Object.keys(en).sort();
    assert.deepEqual(zk, ek);
    assert.ok(zk.length > 0);
  });

  test('all values are non-empty strings', () => {
    for (const [name, dict] of [['zh', zh], ['en', en]]) {
      for (const [key, value] of Object.entries(dict)) {
        assert.equal(typeof value, 'string', `${name}.${key} is a string`);
        assert.ok(value.trim().length > 0, `${name}.${key} is non-empty`);
      }
    }
  });

  test('the dictionaries embedded in client.js match the JSON sources', () => {
    const src = readText('client.js');
    const grab = (name) => {
      const match = src.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n    \\});`));
      assert.ok(match, `const ${name} block found in client.js`);
      return new Function('return (' + match[1] + ')')();
    };
    assert.deepEqual(grab('zh'), zh);
    assert.deepEqual(grab('en'), en);
  });

  test('client.js keeps both generator markers', () => {
    const src = readText('client.js');
    assert.ok(src.includes('    // <ui-locales'));
    assert.ok(src.includes('    // </ui-locales>'));
    assert.ok(
      src.indexOf('    // <ui-locales') < src.indexOf('    // </ui-locales>'),
      'markers are in order',
    );
  });
});

describe('plugin metadata locales', () => {
  test('the locale file carries exactly meta and ui', () => {
    for (const rel of ['locale/en.json', 'locale/zh.json']) {
      assert.deepEqual(Object.keys(readJson(rel)).sort(), ['meta', 'ui']);
    }
  });

  test('en and zh carry meta title, description, and detail', () => {
    for (const rel of ['locale/en.json', 'locale/zh.json']) {
      const meta = readJson(rel).meta;
      assert.ok(meta, `${rel} has meta`);
      assert.ok(meta.title && meta.title.trim(), `${rel} meta.title`);
      assert.ok(meta.description && meta.description.trim(), `${rel} meta.description`);
      assert.ok(meta.detail && meta.detail.trim(), `${rel} meta.detail`);
    }
  });

  test('the detail document exists and is non-trivial', () => {
    const detail = readJson('locale/en.json').meta.detail;
    const path = join(root, detail);
    assert.ok(existsSync(path), `${detail} exists`);
    assert.ok(readText(detail).length > 200, `${detail} has content`);
  });
});

describe('package manifest', () => {
  test('name, exports, and scripts are coherent', () => {
    const pkg = readJson('package.json');
    assert.equal(pkg.name, '@local/dsh-strata-panel');
    assert.equal(pkg.type, 'module');
    assert.equal(pkg.exports['.'], './index.js');
    assert.equal(pkg.exports['./client'], './client.js');
    assert.ok(pkg.exports['./locale/*.json']);
    assert.ok(pkg.exports['./icon']);
    assert.ok(pkg.scripts['build:locale'], 'build:locale script exists');
    assert.ok(pkg.scripts.test, 'test script exists');
    assert.ok(pkg.dsh.bundle.patch === './cordis.patch.yml');
    assert.equal(pkg.dsh.client.platform, 'web');
  });

  test('the client module id matches the package name', () => {
    const pkg = readJson('package.json');
    const src = readText('client.js');
    assert.ok(src.includes(`id: '${pkg.name}'`), 'client.js registers under the package name');
  });

  test('the patch inserts the plugin row with the package name', () => {
    const pkg = readJson('package.json');
    const patch = readText('cordis.patch.yml');
    assert.ok(patch.includes(pkg.name), 'patch references the package');
    assert.ok(patch.includes('id: strata-panel'), 'patch declares the row id');
  });
});
