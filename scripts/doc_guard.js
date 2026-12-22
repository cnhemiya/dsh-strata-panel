#!/usr/bin/env node
/**
 * 文档自检门禁（SPEC 维护规约第 5 条）：
 *  1. markdown 死链        2. 反引号文件名死链     3. 悬空编号
 *  4. 重复定义             5. 数字漂移（"N 例" 对账测试计数）
 *  6. 版本一致（文档声明 vs package.json）
 * 退出码非 0 = 有问题。编号定义判据：表格首列或标题。
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const report = (doc, message) => problems.push(`${relative(root, doc)}: ${message}`);

function walkMd(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git') continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkMd(full, out);
    else if (name.endsWith('.md')) out.push(full);
  }
  return out;
}

const docs = walkMd(root);
const texts = new Map(docs.map((doc) => [doc, readFileSync(doc, 'utf8')]));

// --- 1. markdown dead links ---
const mdLinkRe = /\[[^\]]*\]\(([^)\s]+)\)/g;
// --- 2. backticked file references ---
const tickFileRe = /`([A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:md|json|yml|yaml|js|svg|txt|py|png|webp))`/g;
// --- 3/4. entry ids ---
const ID_PREFIXES = '(?:AC|KL|OPEN|TBD|FND|CS|PR|IN|C)';
const idRe = new RegExp(`\\b${ID_PREFIXES}-\\d{1,3}\\b`, 'g');
const definitionRe = new RegExp(`^\\|\\s*\`?${ID_PREFIXES}-\\d{1,3}\`?\\s*\\||^#{1,6}\\s+${ID_PREFIXES}-\\d{1,3}\\b`, 'gm');

const definitions = new Map(); // id -> [files]
for (const [doc, text] of texts) {
  for (const line of text.split('\n')) {
    const m = line.match(new RegExp(`^\\|\\s*\`?(${ID_PREFIXES}-\\d{1,3})\`?\\s*\\|`))
      || line.match(new RegExp(`^#{1,6}\\s+(${ID_PREFIXES}-\\d{1,3})\\b`));
    // (ID_PREFIXES covers every defined prefix; keep it in sync with SPEC.md.)
    if (m) {
      const list = definitions.get(m[1]) || [];
      list.push(doc);
      definitions.set(m[1], list);
    }
  }
}
for (const [id, files] of definitions) {
  if (files.length > 1) {
    report(files[0], `重复定义 ${id}：同时出现在 ${files.map((f) => relative(root, f)).join('、')}`);
  }
}

// GitHub-style heading anchors for fragment checks.
const anchorCache = new Map();
function anchorsOf(file) {
  if (anchorCache.has(file)) return anchorCache.get(file);
  const set = new Set();
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const slug = m[1].trim().toLowerCase()
      .replace(/[^\p{L}\p{N}_\- ]/gu, '')
      .replace(/ /g, '-');
    set.add(slug);
  }
  anchorCache.set(file, set);
  return set;
}

for (const [doc, text] of texts) {
  // 1. markdown links (+ fragment anchors when present)
  for (const m of text.matchAll(mdLinkRe)) {
    const target = m[1];
    if (/^(https?:|mailto:)/.test(target)) continue;
    const hashIndex = target.indexOf('#');
    const path = hashIndex >= 0 ? target.slice(0, hashIndex) : target;
    const fragment = hashIndex >= 0 ? target.slice(hashIndex + 1) : null;
    const resolved = !path
      ? doc
      : existsSync(join(dirname(doc), path))
        ? join(dirname(doc), path)
        : existsSync(join(root, path)) ? join(root, path) : null;
    if (!resolved) {
      report(doc, `死链 [..](${target})`);
      continue;
    }
    if (fragment && resolved.endsWith('.md') && !anchorsOf(resolved).has(fragment)) {
      report(doc, `锚点 #${fragment} 在 ${path || '本文'} 中不存在`);
    }
  }
  // 2. backticked file references (resolve next to the doc, then repo root).
  // docs/references/ cites paths of external projects (e.g. Strata sources)
  // and is exempt from the local-existence check.
  const exemptFromTickCheck = relative(root, doc).startsWith('docs/references/');
  if (!exemptFromTickCheck) {
    for (const m of text.matchAll(tickFileRe)) {
      const ref = m[1];
      if (!existsSync(join(dirname(doc), ref)) && !existsSync(join(root, ref))) {
        report(doc, `文字死链 \`${ref}\``);
      }
    }
  }
  // 3. dangling ids
  for (const m of text.matchAll(idRe)) {
    if (!definitions.has(m[0])) {
      report(doc, `悬空编号 ${m[0]}（无处定义）`);
    }
  }
}

// --- 5. numeric drift: every "N 例" must match the real test count ---
const testFiles = readdirSync(join(root, 'test')).filter((f) => f.endsWith('.test.js'));
let actualTests = 0;
for (const file of testFiles) {
  const src = readFileSync(join(root, 'test', file), 'utf8');
  actualTests += (src.match(/\btest\('/g) || []).length;
}
const countRe = /(\d+)\s*例/g;
for (const [doc, text] of texts) {
  for (const m of text.matchAll(countRe)) {
    if (Number(m[1]) !== actualTests) {
      report(doc, `数字漂移 "${m[0]}"：实际测试数为 ${actualTests}（取数：grep -o "test('" test/*.test.js | wc -l）`);
    }
  }
}

// --- 6. version consistency (版本：/ Version: / 版本 v… forms) ---
const pkgVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
// The trailing lookahead rejects suffixed versions (e.g. Strata's v0.2.29-62-g…);
// only bare X.Y.Z declarations are reconciled against package.json.
const versionRe = /(?:版本|Version)[：: ]?\s*`?v?(\d+\.\d+\.\d+)(?![-\d.])/g;
// One changelog volume per version: historical volumes stay in the tree, so
// they are exempt from package.json reconciliation; the directory must still
// carry a volume for the current version, and every title matches its filename.
let currentChangelogSeen = false;
for (const [doc, text] of texts) {
  for (const m of text.matchAll(versionRe)) {
    if (m[1] !== pkgVersion) {
      report(doc, `版本不一致：文档写 ${m[1]}，package.json 为 ${pkgVersion}`);
    }
  }
  const rel = relative(root, doc);
  const fileMatch = rel.match(/^docs\/changelog\/changelog-v(\d+\.\d+\.\d+)\.md$/);
  if (fileMatch) {
    const title = text.split('\n', 1)[0].match(/v(\d+\.\d+\.\d+)/);
    if (title && title[1] !== fileMatch[1]) {
      report(doc, `changelog 标题版本 ${title[1]} 与文件名 ${fileMatch[1]} 不一致`);
    }
    if (fileMatch[1] === pkgVersion) currentChangelogSeen = true;
  }
}
if (!currentChangelogSeen) {
  report(join(root, 'package.json'), `缺少当前版本 ${pkgVersion} 的 changelog 卷`);
}

// --- 7. bilingual symmetry (README / manual) ---
for (const [zhRel, enRel] of [
  ['README.md', 'README.en.md'],
  ['docs/manual/manual.md', 'docs/manual/manual.en.md'],
]) {
  const count = (rel) => ((texts.get(join(root, rel)) || '').match(/^## /gm) || []).length;
  const zhCount = count(zhRel);
  const enCount = count(enRel);
  if (zhCount !== enCount) {
    report(join(root, zhRel), `双语不对称：${zhRel} ${zhCount} 节，${enRel} ${enCount} 节`);
  }
}

// --- 7b. UI string key count: "各 N 键" vs the ui key of locale/*.json ---
const dictKeys = (name) => Object.keys(JSON.parse(
  readFileSync(join(root, 'locale', `${name}.json`), 'utf8'),
).ui).length;
const zhKeys = dictKeys('zh');
const enKeys = dictKeys('en');
if (zhKeys !== enKeys) {
  report(join(root, 'locale'), `键数不一致：zh ${zhKeys} / en ${enKeys}`);
}
for (const [doc, text] of texts) {
  for (const m of text.matchAll(/各\s*(\d+)\s*键/g)) {
    const n = Number(m[1]);
    if (n !== zhKeys || n !== enKeys) {
      report(doc, `键数漂移 "${m[0]}"：实际 zh ${zhKeys} / en ${enKeys}`);
    }
  }
}

// --- 7c. issue-ledger status column vocabulary (split volumes) ---
for (const ledgerRel of ['issue-ledger-unresolved.md', 'issue-ledger-resolved.md']) {
  const ledgerPath = join(root, 'docs', 'spec', ledgerRel);
  if (!existsSync(ledgerPath)) {
    report(ledgerPath, '缺少台账分册');
    continue;
  }
  for (const line of readFileSync(ledgerPath, 'utf8').split('\n')) {
    const m = line.match(/^\|\s*((?:AC|KL|OPEN|TBD|FND|CS|PR|C)-\d{1,3})\s*\|\s*([^|]*)\|/);
    if (!m) continue;
    const status = m[2].trim();
    if (!/^(修复中|待取证|✅\s*已修)/.test(status)) {
      report(ledgerPath, `台账 ${m[1]} 状态列 "${status}" 不在词表（修复中 / 待取证 / ✅ 已修）`);
    }
  }
}

// --- 7d. changelog bilingual symmetry (### subsections per half) ---
for (const [doc, text] of texts) {
  if (!relative(root, doc).startsWith('docs/changelog/')) continue;
  const sep = text.indexOf('\n---\n');
  if (sep < 0) continue;
  const count = (part) => (part.match(/^### /gm) || []).length;
  const zhCount = count(text.slice(0, sep));
  const enCount = count(text.slice(sep + 5));
  if (zhCount !== enCount) {
    report(doc, `changelog 双语不对称：中文半 ${zhCount} 个 ### 小节，英文半 ${enCount} 个`);
  }
}

// --- 7e. README language line fixed order (中文 before English) ---
for (const rel of ['README.md', 'README.en.md']) {
  const text = texts.get(join(root, rel)) || '';
  const line = text.split('\n').find((l) => l.includes('语言：') || l.includes('Language:'));
  if (!line) continue;
  const zhPos = line.indexOf('中文');
  const enPos = line.indexOf('English');
  if (zhPos >= 0 && enPos >= 0 && zhPos > enPos) {
    report(join(root, rel), '语言行顺序异常：中文应在 English 之前');
  }
}

// --- 8. volume count: "N 分册" vs docs/spec/ file count ---
const specCount = readdirSync(join(root, 'docs', 'spec')).filter((f) => f.endsWith('.md')).length;
const zhNum = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
for (const [doc, text] of texts) {
  for (const m of text.matchAll(/([一二三四五六七八九十]|\d+)\s*分册/g)) {
    const n = zhNum[m[1]] !== undefined ? zhNum[m[1]] : Number(m[1]);
    if (n !== specCount) {
      report(doc, `分册数量漂移 "${m[0]}"：docs/spec/ 实有 ${specCount} 篇`);
    }
  }
}

if (problems.length) {
  for (const problem of problems) console.error(problem);
  console.error(`doc_guard: ${problems.length} 个问题`);
  process.exit(1);
}
console.log(`doc_guard: OK（${docs.length} 篇文档，编号 ${definitions.size} 个，测试 ${actualTests} 例，版本 ${pkgVersion}）`);
