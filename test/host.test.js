import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { apply, normalizeBaseUrl } from '../index.js';

const ROUTE_PATH = '/api/strata-panel/metrics';
const DEFAULT_BASE = 'http://127.0.0.1:8080';

function makeCtx() {
  const routes = [];
  const disposers = [];
  const ctx = {
    webServer: {
      register(route) {
        routes.push(route);
        return () => {
          const index = routes.indexOf(route);
          if (index >= 0) routes.splice(index, 1);
        };
      },
    },
    effect(fn) {
      const dispose = fn();
      disposers.push(dispose);
      return dispose;
    },
  };
  return { ctx, routes, disposers };
}

function makeReq(search = '') {
  return { url: ROUTE_PATH + search };
}

function makeRes() {
  return {
    statusCode: null,
    headers: null,
    body: null,
    writeHead(code, headers) {
      this.statusCode = code;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
}

function metricsPayload() {
  return { engine: { model: 'test-model' }, live: { state: 'idle' } };
}

function jsonResponse(payload, { status = 200, type = 'application/json' } = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': type },
  });
}

function stubFetch(impl) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return impl(url, options, calls.length);
  };
  return { calls, restore: () => { globalThis.fetch = original; } };
}

describe('normalizeBaseUrl', () => {
  test('accepts http(s) URLs and trims whitespace and trailing slashes', () => {
    assert.equal(normalizeBaseUrl('http://127.0.0.1:8080'), 'http://127.0.0.1:8080');
    assert.equal(normalizeBaseUrl('https://strata.example.com///'), 'https://strata.example.com');
    assert.equal(normalizeBaseUrl('  http://host:1  '), 'http://host:1');
  });

  test('rejects other schemes, non-strings, and overlong values', () => {
    assert.equal(normalizeBaseUrl('ftp://host'), null);
    assert.equal(normalizeBaseUrl('javascript:alert(1)'), null);
    assert.equal(normalizeBaseUrl('file:///etc/passwd'), null);
    assert.equal(normalizeBaseUrl(null), null);
    assert.equal(normalizeBaseUrl(42), null);
    assert.equal(normalizeBaseUrl('http://' + 'a'.repeat(500)), null); // 507 chars
  });

  test('accepts a URL of exactly the length limit', () => {
    const url = 'http://a' + 'b'.repeat(492); // exactly 500 chars
    assert.equal(url.length, 500);
    assert.equal(normalizeBaseUrl(url), url);
  });
});

describe('metrics proxy route', () => {
  let fetchStub;

  beforeEach(() => {
    fetchStub = stubFetch(async () => jsonResponse(metricsPayload()));
  });
  afterEach(() => fetchStub.restore());

  test('registers exactly one exact route', () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    assert.equal(routes.length, 1);
    assert.equal(routes[0].kind, 'exact');
    assert.equal(routes[0].path, ROUTE_PATH);
  });

  test('disposer removes the route registration', () => {
    const { ctx, routes, disposers } = makeCtx();
    apply(ctx, {});
    assert.equal(routes.length, 1);
    for (const dispose of disposers) dispose();
    assert.equal(routes.length, 0);
  });

  test('proxies upstream JSON with no-store headers', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const res = makeRes();
    await routes[0].handler(makeReq(), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['content-type'], 'application/json');
    assert.deepEqual(JSON.parse(res.body), metricsPayload());
    assert.equal(fetchStub.calls.length, 1);
    assert.equal(fetchStub.calls[0].url, `${DEFAULT_BASE}/metrics`);
  });

  test('forwards only whitelisted requests values', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const cases = [
      ['?requests=all', '?requests=all'],
      ['?requests=5', '?requests=5'],
      ['?requests=500', '?requests=500'],
      ['?requests=501', ''],
      ['?requests=0', ''],
      ['?requests=abc', ''],
      ['?requests=', ''],
      ['?foo=1', ''],
    ];
    for (const [caseIndex, [search, expected]] of cases.entries()) {
      // A unique base address per case keeps the success cache from swallowing
      // the repeated plain URL of consecutive dropped-parameter cases.
      fetchStub.restore();
      fetchStub = stubFetch(async () => jsonResponse(metricsPayload()));
      const { ctx, routes: caseRoutes } = makeCtx();
      const base = `http://case${caseIndex}:1`;
      apply(ctx, { baseUrl: base });
      await caseRoutes[0].handler(makeReq(search), makeRes());
      assert.equal(fetchStub.calls.length, 1, `search=${search} fetches once`);
      assert.equal(fetchStub.calls[0].url, `${base}/metrics${expected}`, `search=${search}`);
    }
  });

  test('baseUrl override redirects the upstream call', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    await routes[0].handler(makeReq('?baseUrl=http://127.0.0.1:9999'), makeRes());
    assert.equal(fetchStub.calls[0].url, 'http://127.0.0.1:9999/metrics');
  });

  test('allowBaseUrlOverride=false rejects overrides with 400', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, { allowBaseUrlOverride: false });
    const res = makeRes();
    await routes[0].handler(makeReq('?baseUrl=http://127.0.0.1:9'), res);
    assert.equal(res.statusCode, 400);
    assert.equal(JSON.parse(res.body).error, 'override_disabled');
    assert.equal(fetchStub.calls.length, 0);
  });

  test('oversized upstream bodies answer 502 without caching', async () => {
    fetchStub.restore();
    fetchStub = stubFetch(async () => new Response('x'.repeat(9 * 1024 * 1024), {
      headers: { 'content-type': 'application/json' },
    }));
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const res = makeRes();
    await routes[0].handler(makeReq(), res);
    assert.equal(res.statusCode, 502);
    assert.equal(JSON.parse(res.body).error, 'response_too_large');
    // Not cached: a second call still hits the (stubbed) upstream.
    const second = makeRes();
    await routes[0].handler(makeReq(), second);
    assert.equal(fetchStub.calls.length, 2);
  });

  test('invalid baseUrl override is rejected with 400 and never fetched', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const res = makeRes();
    await routes[0].handler(makeReq('?baseUrl=ftp://host'), res);
    assert.equal(res.statusCode, 400);
    assert.equal(JSON.parse(res.body).error, 'invalid_baseUrl');
    assert.equal(fetchStub.calls.length, 0);
  });

  test('sends the apiKey only to the configured default address', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, { apiKey: 'secret', baseUrl: 'http://default:1111' });
    await routes[0].handler(makeReq(), makeRes());
    assert.equal(fetchStub.calls[0].options.headers.authorization, 'Bearer secret');

    fetchStub.calls.length = 0;
    await routes[0].handler(makeReq('?baseUrl=http://other:2222'), makeRes());
    assert.equal(fetchStub.calls[0].options.headers.authorization, undefined);
  });

  test('upstream failure answers 502 with a structured error', async () => {
    fetchStub.restore();
    fetchStub = stubFetch(async () => {
      throw new Error('connect ECONNREFUSED');
    });
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const res = makeRes();
    await routes[0].handler(makeReq(), res);
    assert.equal(res.statusCode, 502);
    const body = JSON.parse(res.body);
    assert.equal(body.error, 'strata_unreachable');
    assert.match(body.message, /ECONNREFUSED/);
    assert.equal(body.baseUrl, DEFAULT_BASE);
  });

  test('timeout failures report the timeout duration', async () => {
    fetchStub.restore();
    fetchStub = stubFetch(async () => {
      throw Object.assign(new Error('aborted'), { name: 'TimeoutError' });
    });
    const { ctx, routes } = makeCtx();
    apply(ctx, { timeoutMs: 1234 });
    const res = makeRes();
    await routes[0].handler(makeReq(), res);
    assert.equal(res.statusCode, 502);
    assert.match(JSON.parse(res.body).message, /timed out after 1234ms/);
  });

  test('caches successful plain responses and skips the second fetch', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    await routes[0].handler(makeReq(), makeRes());
    await routes[0].handler(makeReq(), makeRes());
    assert.equal(fetchStub.calls.length, 1);
  });

  test('cacheMs=0 disables caching', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, { cacheMs: 0 });
    await routes[0].handler(makeReq(), makeRes());
    await routes[0].handler(makeReq(), makeRes());
    assert.equal(fetchStub.calls.length, 2);
  });

  test('failed responses are not cached', async () => {
    fetchStub.restore();
    let attempt = 0;
    fetchStub = stubFetch(async () => {
      attempt += 1;
      if (attempt === 1) throw new Error('down');
      return jsonResponse(metricsPayload());
    });
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    const first = makeRes();
    await routes[0].handler(makeReq(), first);
    assert.equal(first.statusCode, 502);
    const second = makeRes();
    await routes[0].handler(makeReq(), second);
    assert.equal(second.statusCode, 200);
    assert.equal(fetchStub.calls.length, 2);
  });

  test('caches per target address', async () => {
    const { ctx, routes } = makeCtx();
    apply(ctx, {});
    await routes[0].handler(makeReq('?baseUrl=http://a:1'), makeRes());
    await routes[0].handler(makeReq('?baseUrl=http://b:2'), makeRes());
    await routes[0].handler(makeReq('?baseUrl=http://a:1'), makeRes()); // cache hit
    assert.equal(fetchStub.calls.length, 2);
    assert.equal(fetchStub.calls[0].url, 'http://a:1/metrics');
    assert.equal(fetchStub.calls[1].url, 'http://b:2/metrics');
  });

  test('invalid configured baseUrl warns and falls back to the default', async () => {
    const warn = mock.method(console, 'warn', () => {});
    try {
      const { ctx, routes } = makeCtx();
      apply(ctx, { baseUrl: 'garbage' });
      await routes[0].handler(makeReq(), makeRes());
      assert.ok(warn.mock.callCount() >= 1, 'console.warn called');
      assert.equal(fetchStub.calls[0].url, `${DEFAULT_BASE}/metrics`);
    } finally {
      warn.mock.restore();
    }
  });
});
