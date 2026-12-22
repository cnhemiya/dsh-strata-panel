#!/usr/bin/env node
/**
 * Regenerates the embedded UI dictionaries in client.js from the `ui` key of
 * locale/zh.json and locale/en.json.
 *
 * The browser module loader cannot import sibling files, so client.js embeds
 * the dictionaries between generator markers. Edit the `ui` key of
 * locale/zh.json and locale/en.json, then run: npm run build:locale
 *
 * The pure helpers (validateDictionaries, renderClientBlock) are exported for
 * the unit tests in test/build-locale.test.js.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateDictionaries(zh, en) {
  const fail = (message) => {
    throw new Error(message);
  };
  const zk = Object.keys(zh);
  const ek = Object.keys(en);
  if (!zk.length) fail('the ui dictionary of locale/zh.json is empty');
  const zhOnly = zk.filter((key) => !ek.includes(key));
  const enOnly = ek.filter((key) => !zk.includes(key));
  if (zhOnly.length || enOnly.length) {
    fail(`locale key mismatch — zh only: ${JSON.stringify(zhOnly)}; en only: ${JSON.stringify(enOnly)}`);
  }
  for (const [name, dict] of [['zh', zh], ['en', en]]) {
    for (const [key, value] of Object.entries(dict)) {
      if (typeof value !== 'string' || !value.trim()) {
        fail(`the ui dictionary of locale/${name}.json: "${key}" must be a non-empty string`);
      }
    }
  }
  return zk.length;
}

export function renderClientBlock(client, zh, en) {
  const startMarker = '    // <ui-locales';
  const endMarker = '    // </ui-locales>';
  const start = client.indexOf(startMarker);
  const end = client.indexOf(endMarker);
  if (start < 0 || end < 0 || end < start) {
    throw new Error('client.js is missing the ui-locales markers');
  }
  const endOfStartLine = client.indexOf('\n', start) + 1;
  const indent = (json) => json.replace(/\n/g, '\n    ');
  return client.slice(0, start)
    + client.slice(start, endOfStartLine) // the start marker line, newline included
    + `    const zh = ${indent(JSON.stringify(zh, null, 4))};\n`
    + '\n'
    + `    const en = ${indent(JSON.stringify(en, null, 4))};\n`
    + client.slice(end); // from the end marker line onward
}

export function buildLocale(root) {
  const readUi = (name) => {
    const doc = JSON.parse(readFileSync(join(root, 'locale', `${name}.json`), 'utf8'));
    if (!doc || typeof doc.ui !== 'object' || doc.ui === null) {
      throw new Error(`locale/${name}.json is missing the ui dictionary`);
    }
    return doc.ui;
  };
  const zh = readUi('zh');
  const en = readUi('en');
  const count = validateDictionaries(zh, en);
  const clientPath = join(root, 'client.js');
  writeFileSync(clientPath, renderClientBlock(readFileSync(clientPath, 'utf8'), zh, en));
  return count;
}

const invokedDirectly = process.argv[1] === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  try {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..');
    console.log(`client.js regenerated: ${buildLocale(root)} keys per dictionary`);
  } catch (error) {
    console.error(String((error && error.message) || error));
    process.exit(1);
  }
}
