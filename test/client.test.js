import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zhDict = JSON.parse(readFileSync(join(root, 'locale', 'ui', 'zh.json'), 'utf8'));
const zhT = (key) => (zhDict[key] !== undefined ? zhDict[key] : key);

// --- minimal synchronous React stand-in (first render only) ---
// `effects`, when given, collects every effect cleanup so lifecycle tests can
// run them (unmount simulation).
function makeReact(effects) {
  return {
    createElement(type, props, ...children) {
      const flatChildren = children.flat(Infinity);
      if (typeof type === 'function') {
        // Render function components (Section, Row, DetailPanel, ...) inline
        // so the resulting tree contains real element nodes.
        return type({ ...(props || {}), children: flatChildren });
      }
      return { type, props: props || {}, children: flatChildren };
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}];
    },
    // Effects only run when a collector is provided: render-only tests must
    // not trigger the real polling chain (timers + fetch).
    useEffect(fn) {
      if (!effects) return;
      effects.push(fn());
    },
    useLayoutEffect(fn) {
      if (!effects) return;
      effects.push(fn());
    },
    useCallback(fn) { return fn; },
    useMemo(fn) { return fn(); },
    useRef(initial) { return { current: initial }; },
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot(); },
  };
}

function makeDocument() {
  const tags = [];
  const STYLE_ID = '@local/dsh-strata-panel/styles';
  return {
    tags,
    querySelector(selector) {
      if (selector.includes(STYLE_ID) && tags.length) return tags[0];
      return null;
    },
    createElement() {
      const tag = {
        dataset: {},
        textContent: '',
        remove() {
          const index = tags.indexOf(tag);
          if (index >= 0) tags.splice(index, 1);
        },
      };
      tags.push(tag);
      return tag;
    },
    head: { appendChild() {} },
    addEventListener() {},
    removeEventListener() {},
  };
}

function makeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

function findByClass(tree, classPart) {
  let found = null;
  walk(tree, (el) => {
    if (!found
      && typeof el.props.className === 'string'
      && el.props.className.includes(classPart)) found = el;
  });
  return found;
}

function parentOf(tree, target) {
  let found = null;
  walk(tree, (el) => {
    if (found) return;
    if ((el.children || []).includes(target)) found = el;
  });
  return found;
}

function containsText(tree, text) {
  let found = false;
  walk(tree, (el) => {
    if (found) return;
    for (const child of el.children) {
      if (typeof child === 'string' && child.includes(text)) {
        found = true;
        return;
      }
    }
  });
  return found;
}

function countByClass(tree, className) {
  let count = 0;
  walk(tree, (el) => {
    if (el.props.className === className) count += 1;
  });
  return count;
}

const sampleSnap = {
  engine: {
    model: 'test-model', max_context: 1048576, kv: 'int8',
    version: '0.1.76', spec: 5, mtp_max: 3,
  },
  live: {
    state: 'generating', prompt_tokens: 500000, generated: 1200, max_tokens: 4096,
    elapsed_s: 12.5, tok_s: 92.3, prefill_tok_s_mean: 85.1, reused: 400000, queued: 0,
  },
  totals: {
    requests: 10, prompt_tokens: 1000000, reused: 800000, output_tokens: 50000,
    decode_ms: 500000, drafts_offered: 1000, drafts_accepted: 800,
  },
  hardware: {
    gpu_util: 45, gpu_mem_used: 18e9, gpu_mem_total: 24e9, gpu_temp: 62.4,
    gpu_power: 240, gpu_power_limit: 265, cpu: 21.3, ram_used: 8e9,
  },
  history: { tok_s: [10, 20, 30], gpu_util: [40, 50, 60] },
  requests: [{
    id: 'r1', time: 1796878923, duration_s: 13.4, finish: 'stop',
    prompt_tokens: 1000, reused: 800, output_tokens: 200,
    decode_tok_s: 90.7, hit_rate: 0.88,
  }],
};

function detailProps(overrides = {}) {
  return {
    snap: sampleSnap,
    error: null,
    t: zhT,
    freshText: null,
    widths: { bar: 300, panel: 560 },
    onWidth: () => {},
    address: '',
    onAddress: () => {},
    barItems: { model: false, tokS: true, prefill: false, gpuUtil: true, gpuMem: false, gpuTemp: false, cpu: false, ram: false, queued: true, requests: false },
    onToggleBarItem: () => {},
    lang: 'auto',
    onLang: () => {},
    ...overrides,
  };
}

let captured;
let mod;
let doc;
const originalStorage = globalThis.localStorage;

before(async () => {
  doc = makeDocument();
  global.window = { __ModuleLoader__: { load: (def) => { captured = def; } } };
  global.document = doc;
  await import('../client.js');
  assert.ok(captured, 'client.js registered a module definition');
  const React = makeReact();
  const ReactDOM = { createPortal: (element) => element };
  mod = captured.factory((name) => {
    if (name === 'react') return React;
    if (name === 'react-dom') return ReactDOM;
    throw new Error('unexpected require: ' + name);
  });
});

function runApply() {
  const disposers = [];
  let registeredLocale = null;
  let slotKey = null;
  let entry = null;
  const ctx = {
    effect(fn) {
      const dispose = fn();
      disposers.push(dispose);
      return dispose;
    },
    locale: {
      register(ns, dicts) {
        registeredLocale = { ns, dicts };
        return () => {};
      },
      subscribe() { return () => {}; },
      getSnapshot() { return { active: 'zh' }; },
    },
    slots: {
      inject(key, callback) {
        slotKey = key;
        callback();
        return () => {};
      },
      register(options, component) {
        entry = { options, component };
        return () => {};
      },
    },
  };
  mod.apply(ctx);
  return { disposers, registeredLocale, slotKey, entry };
}

describe('client module wiring', () => {
  test('the module id equals the package name', () => {
    assert.equal(captured.id, '@local/dsh-strata-panel');
  });

  test('apply registers styles, dictionaries, locale sync, and the dock entry', () => {
    doc.tags.length = 0;
    const { disposers, registeredLocale, slotKey, entry } = runApply();

    assert.deepEqual(mod.inject, ['slots', 'locale']);
    assert.equal(doc.tags.length, 1, 'one deduplicated style tag');
    assert.ok(doc.tags[0].textContent.includes('.spBar'));
    assert.ok(doc.tags[0].textContent.includes('.spPanel'));
    assert.equal(registeredLocale.ns, 'strataPanel');
    assert.ok(registeredLocale.dicts.zh['state.idle']);
    assert.ok(registeredLocale.dicts.en['state.idle']);
    assert.equal(slotKey, 'conversation.composer.dock');
    assert.equal(entry.options.id, 'strata-panel');
    assert.equal(entry.options.order, 10);
    assert.equal(typeof entry.component, 'function');
    for (const dispose of disposers) dispose();
    assert.equal(doc.tags.length, 0, 'style tag removed on disposal');
  });

  test('the context meter track uses a per-theme token, never a white layer color', () => {
    // Regression lock for the "black gap" report: light theme defines
    // bg-layer-1/2/3 as pure white, so a layer-token track is invisible and
    // the near-black brand fill reads as a stray black bar between rows.
    doc.tags.length = 0;
    const { disposers } = runApply();
    const cssText = doc.tags[0].textContent;
    assert.match(
      cssText,
      /\.spMeter\{[^}]*background:var\(--dsw-alias-border-l3\)/,
      'meter track uses the host ring-track token (visible in light and dark)',
    );
    assert.doesNotMatch(
      cssText,
      /\.spMeter\{[^}]*--dsw-alias-bg-layer-2/,
      'meter track must not use a layer token (white in light theme)',
    );
    for (const dispose of disposers) dispose();
  });
});

describe('StrataPanel first render', () => {
  test('renders the collapsed bar with brand, status dot, and toggle', () => {
    const { entry } = runApply();
    const tree = entry.component({
      localeStore: { value: 'zh', listeners: new Set() },
    });

    assert.ok(containsText(tree, 'Strata'), 'brand label present');
    const bar = findByClass(tree, 'spBar');
    assert.ok(bar, 'status bar present');
    assert.equal(bar.type, 'button', 'the whole bar is an accessible toggle');
    assert.equal(bar.props['aria-expanded'], false);
    assert.ok(bar.props.title, 'bar carries a title hint');
    assert.ok(findByClass(tree, 'spDot'), 'status dot present');
    assert.equal(findByClass(tree, 'spPanel'), null, 'no detail panel while collapsed');
  });

  test('auto language follows the host locale and falls back to Chinese', () => {
    const { entry } = runApply();
    const zhTree = entry.component({ localeStore: { value: 'zh', listeners: new Set() } });
    assert.ok(containsText(zhTree, '加载中…'), 'zh host locale renders Chinese');

    const enTree = entry.component({ localeStore: { value: 'en', listeners: new Set() } });
    assert.ok(containsText(enTree, 'Loading…'), 'en host locale renders English');

    const jaTree = entry.component({ localeStore: { value: 'ja', listeners: new Set() } });
    assert.ok(containsText(jaTree, '加载中…'), 'unsupported host locale falls back to Chinese');
  });

  test('renders without a locale store (defensive fallback)', () => {
    const { entry } = runApply();
    const tree = entry.component({});
    assert.ok(containsText(tree, 'Strata'));
    assert.ok(containsText(tree, '加载中…'));
  });
});

describe('DetailPanel rendering', () => {
  test('renders the sections, derived metrics, and sparklines from a snapshot', () => {
    const tree = mod.__test.DetailPanel(detailProps());
    // Section titles come through t().
    for (const title of ['引擎', '当前请求', '累计统计', '硬件', '最近请求']) {
      assert.ok(containsText(tree, title), `section "${title}" rendered`);
    }
    // Derived values: context usage 500000/1048576 = 47.7%, reuse 80%, drafts 80%.
    assert.ok(containsText(tree, '47.7%'), 'context usage percentage');
    assert.ok(containsText(tree, '80.0%'), 'prefix reuse / draft acceptance');
    assert.ok(containsText(tree, '100.0 tok/s'), 'average decode rate');
    // Raw data passthrough.
    assert.ok(containsText(tree, 'test-model'));
    assert.ok(containsText(tree, '正常结束'), 'finish reason localized');
    assert.ok(containsText(tree, '13.4s'), 'request duration');
    // Two sparklines.
    assert.equal(countByClass(tree, 'spSpark'), 2);
    // Options button present; options block collapsed by default.
    assert.ok(containsText(tree, '选项'));
    assert.equal(countByClass(tree, 'spOpts'), 0, 'options block collapsed');
    assert.equal(countByClass(tree, 'spOptsBtn'), 1, 'options button present');
  });

  test('the context meter locks its DOM slot: wrapper after the usage row, clamped fill, omitted without data', () => {
    // With usage known (500000/1048576 = 47.7%): the meter sits in an
    // unstyled wrapper directly after the usage row — the slot the "black
    // gap" report pointed at — with the fill width clamped to the percentage.
    const tree = mod.__test.DetailPanel(detailProps());
    const meter = findByClass(tree, 'spMeter');
    assert.ok(meter, 'meter rendered when usage is known');
    assert.equal(meter.props['aria-hidden'], true, 'meter is decorative only');
    const wrapper = parentOf(tree, meter);
    assert.ok(wrapper, 'meter lives in its own wrapper node');
    assert.equal(wrapper.props.className, undefined, 'wrapper carries no class of its own');
    assert.equal(wrapper.children.length, 2, 'wrapper holds exactly [usage row, meter]');
    const [usageRow, meterChild] = wrapper.children;
    assert.equal(meterChild, meter, 'meter is the wrapper second child');
    assert.ok(usageRow.props.className.includes('spRow'), 'first child is the usage row');
    assert.ok(containsText(usageRow, '上下文占用'), 'usage row is the context-usage row');
    const fill = findByClass(tree, 'spMeterFill');
    assert.equal(fill.props.style.width, '47.7%', 'fill width equals the usage percentage');

    // Over capacity: the fill clamps to 100% instead of overflowing the track.
    const over = mod.__test.DetailPanel(detailProps({
      snap: {
        ...sampleSnap,
        live: { ...sampleSnap.live, prompt_tokens: sampleSnap.engine.max_context * 2 },
      },
    }));
    assert.equal(findByClass(over, 'spMeterFill').props.style.width, '100.0%', 'fill clamps at 100%');

    // Without prompt tokens or a request fallback: no meter at all, so the
    // slot between the usage row and the next rows cannot reappear as an
    // artifact when usage is unknown.
    const unknown = mod.__test.DetailPanel(detailProps({
      snap: {
        ...sampleSnap,
        live: { ...sampleSnap.live, prompt_tokens: undefined },
        requests: [],
      },
    }));
    assert.equal(findByClass(unknown, 'spMeter'), null, 'no meter without usage data');
    assert.ok(containsText(unknown, '上下文占用'), 'usage row still rendered as a dash');
  });

  test('shows the stale banner when disconnected with a last snapshot', () => {
    const tree = mod.__test.DetailPanel(detailProps({
      error: 'strata unreachable',
      freshText: '最后更新 42s 前',
    }));
    assert.ok(containsText(tree, '连接已断开，以下为最后成功获取的数据'));
    assert.ok(containsText(tree, '最后更新 42s 前'));
    // Stale data still renders below the banner.
    assert.ok(containsText(tree, 'test-model'));
  });

  test('shows the offline hint when disconnected without a snapshot', () => {
    const tree = mod.__test.DetailPanel(detailProps({
      snap: null,
      error: 'connect ECONNREFUSED',
    }));
    assert.ok(containsText(tree, '无法连接 Strata 服务，请检查 baseUrl 配置与服务器状态。'));
    assert.ok(containsText(tree, 'connect ECONNREFUSED'));
  });

  test('shows a loading state when opened before the first snapshot', () => {
    const tree = mod.__test.DetailPanel(detailProps({ snap: null, error: null }));
    assert.ok(containsText(tree, '加载中…'));
  });
});

describe('pure helpers', () => {
  // Access lazily: describe bodies run at collection time, before `before`.
  const helpers = () => mod.__test;

  test('fmtTokens abbreviates large numbers', () => {
    const { fmtTokens } = helpers();
    assert.equal(fmtTokens(null), '—');
    assert.equal(fmtTokens(999), '999');
    assert.equal(fmtTokens(1500), '1.5k');
    assert.equal(fmtTokens(1048576), '1.05M');
  });

  test('fmtBytes switches units at 1 GiB', () => {
    const { fmtBytes } = helpers();
    assert.equal(fmtBytes(null), '—');
    assert.equal(fmtBytes(512 * 1048576), '512 MiB');
    assert.equal(fmtBytes(8 * 1073741824), '8.0 GiB');
  });

  test('fmtPct and fmtDur format ratios and durations', () => {
    const { fmtPct, fmtDur } = helpers();
    assert.equal(fmtPct(null), '—');
    assert.equal(fmtPct(0.882), '88.2%');
    assert.equal(fmtDur(null), '—');
    assert.equal(fmtDur(12.34), '12.3s');
    assert.equal(fmtDur(83), '1m 23s');
  });

  test('stateLabel localizes live states', () => {
    const { stateLabel } = helpers();
    assert.equal(stateLabel('idle', { queued: 0 }, zhT), '空闲');
    assert.equal(stateLabel('idle', { queued: 2 }, zhT), '排队');
    assert.equal(stateLabel('generating', null, zhT), '生成中');
    assert.equal(stateLabel('offline', null, zhT), 'Strata 不可达');
    assert.equal(stateLabel('unknown', null, zhT), '未知', 'the sentinel goes through the dictionary');
    assert.equal(stateLabel('weird', null, zhT), 'weird');
  });

  test('finishLabel maps Strata finish values and passes unknown ones through', () => {
    const { finishLabel } = helpers();
    assert.equal(finishLabel('stop', zhT), '正常结束');
    assert.equal(finishLabel('cancel', zhT), '已取消');
    assert.equal(finishLabel('disconnect', zhT), '连接断开');
    assert.equal(finishLabel('timeout', zhT), '超时');
    assert.equal(finishLabel('tool', zhT), '工具调用');
    assert.equal(finishLabel(null, zhT), '—');
    assert.equal(finishLabel('future_value', zhT), 'future_value');
  });
});

describe('settings helpers and persistence', () => {
  test('clampWidth bounds and repairs values', () => {
    const { clampWidth, WIDTH_LIMITS } = mod.__test;
    assert.equal(clampWidth(400, ...WIDTH_LIMITS.bar), 400);
    assert.equal(clampWidth(10, ...WIDTH_LIMITS.bar), WIDTH_LIMITS.bar[0]);
    assert.equal(clampWidth(99999, ...WIDTH_LIMITS.bar), WIDTH_LIMITS.bar[1]);
    assert.equal(clampWidth('abc', ...WIDTH_LIMITS.bar), WIDTH_LIMITS.bar[0]);
  });

  test('isHttpUrl accepts only http(s) URLs within the length limit', () => {
    const { isHttpUrl } = mod.__test;
    assert.ok(isHttpUrl('http://host'));
    assert.ok(isHttpUrl('https://host:8080'));
    assert.ok(isHttpUrl('http://a' + 'b'.repeat(492)), 'exactly 500 chars passes');
    assert.ok(!isHttpUrl('ftp://host'));
    assert.ok(!isHttpUrl('host'));
    assert.ok(!isHttpUrl(''));
    assert.ok(!isHttpUrl('http://' + 'a'.repeat(500)), 'overlong values fail like the Host does');
  });

  test('widths default without storage, round-trip, and repair corrupt payloads', () => {
    const { loadWidths, saveWidths, DEFAULT_WIDTHS, WIDTH_LIMITS } = mod.__test;
    globalThis.localStorage = undefined; // no storage: defaults
    assert.deepEqual(loadWidths(), DEFAULT_WIDTHS);

    const storage = makeStorage();
    globalThis.localStorage = storage;
    assert.deepEqual(loadWidths(), DEFAULT_WIDTHS); // empty storage: defaults

    saveWidths({ bar: 350, panel: 600 });
    assert.deepEqual(loadWidths(), { bar: 350, panel: 600 });

    // Corrupt or partial payloads fall back to defaults, never to clamp floors.
    storage.setItem('@local/dsh-strata-panel:widths', '{"bar": "wide"}');
    assert.deepEqual(loadWidths(), DEFAULT_WIDTHS);
    storage.setItem('@local/dsh-strata-panel:widths', 'not json');
    assert.deepEqual(loadWidths(), DEFAULT_WIDTHS);
    storage.setItem('@local/dsh-strata-panel:widths', '{"panel": 99999}');
    assert.deepEqual(loadWidths(), { bar: DEFAULT_WIDTHS.bar, panel: WIDTH_LIMITS.panel[1] });
  });

  test('bar items default, persist, and ignore malformed entries', () => {
    const { loadBarItems, saveBarItems, BAR_ITEM_DEFAULTS, BAR_ITEM_KEYS } = mod.__test;
    globalThis.localStorage = makeStorage();
    assert.deepEqual(loadBarItems(), BAR_ITEM_DEFAULTS);
    assert.equal(BAR_ITEM_KEYS.every((key) => typeof BAR_ITEM_DEFAULTS[key] === 'boolean'), true);

    saveBarItems({ ...BAR_ITEM_DEFAULTS, model: true });
    assert.equal(loadBarItems().model, true);

    globalThis.localStorage.map.set('@local/dsh-strata-panel:barItems', '{"model": "yes"}');
    assert.deepEqual(loadBarItems(), BAR_ITEM_DEFAULTS); // non-boolean ignored
  });

  test('language choice defaults to auto and persists zh/en', () => {
    const { loadLang, saveLang } = mod.__test;
    globalThis.localStorage = makeStorage();
    assert.equal(loadLang(), 'auto');
    saveLang('en');
    assert.equal(loadLang(), 'en');
    globalThis.localStorage.map.set('@local/dsh-strata-panel:lang', 'de');
    assert.equal(loadLang(), 'auto'); // unsupported values fall back to auto
  });
});

describe('error classification', () => {
  test('makeClassify maps host error payloads to localized messages', () => {
    const { makeClassify } = mod.__test;
    const classify = makeClassify((key) => key); // identity translator
    assert.equal(classify(401, null), 'err.auth');
    assert.equal(classify(400, { error: 'invalid_baseUrl' }), 'err.invalidUrl');
    assert.equal(classify(502, { error: 'response_too_large' }), 'err.tooLarge');
    assert.equal(
      classify(502, { message: 'strata request timed out after 5000ms' }),
      'err.timeout',
    );
    assert.equal(
      classify(502, { message: 'connect ECONNREFUSED', baseUrl: 'http://x:1' }),
      'err.unreachable · http://x:1',
    );
    assert.equal(classify(502, { message: 'gateway down' }), 'err.unreachable');
    assert.equal(classify(500, null), 'err.http (HTTP 500)');
    assert.equal(classify(418, { teapot: true }), 'err.http (HTTP 418)');
  });

  test('the classifier follows a changing translator (no stale closure)', () => {
    const { makeClassify } = mod.__test;
    let current = (key) => key;
    const classify = makeClassify((key) => current(key));
    current = (key) => `zh:${key}`;
    assert.equal(classify(401, null), 'zh:err.auth');
  });
});

describe('polling lifecycle', () => {
  test('fetches the metrics route and cleanup aborts the chain', async () => {
    const effects = [];
    const ReactWithEffects = makeReact(effects);
    const ReactDOMStub = { createPortal: (element) => element };
    const localMod = captured.factory((name) => {
      if (name === 'react') return ReactWithEffects;
      if (name === 'react-dom') return ReactDOMStub;
      throw new Error('unexpected require: ' + name);
    });

    const calls = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      return new Response(
        JSON.stringify({ engine: { model: 'm' }, live: { state: 'idle' } }),
        { headers: { 'content-type': 'application/json' } },
      );
    };
    try {
      const tree = localMod.__test.StrataPanel({
        localeStore: { value: 'zh', listeners: new Set() },
      });
      assert.ok(tree, 'panel rendered');
      await new Promise((resolve) => setTimeout(resolve, 10));
      assert.ok(calls.length >= 1, 'polling fetched the metrics route');
      assert.equal(calls[0].url, '/api/strata-panel/metrics');

      // Unmount simulation: run every recorded effect cleanup.
      for (const cleanup of effects) {
        if (typeof cleanup === 'function') cleanup();
      }
      assert.ok(calls[0].options.signal.aborted, 'cleanup aborts the in-flight fetch');
      const countAfterCleanup = calls.length;
      await new Promise((resolve) => setTimeout(resolve, 10));
      assert.equal(calls.length, countAfterCleanup, 'no further polls after cleanup');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test.after(() => {
  globalThis.localStorage = originalStorage;
});
