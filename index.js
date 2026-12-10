/**
 * Host half of the Strata monitor panel bundle.
 *
 * The Strata Terminal server sends no CORS headers, so the browser cannot
 * fetch it directly. This half proxies its read-only monitoring endpoint over
 * a same-origin DSH Web route; the Client half polls
 * `/api/strata-panel/metrics` and renders the composer dock entry.
 *
 * The proxy is read-only by design: it forwards `GET /metrics` and never the
 * load/unload/settings control endpoints.
 */

const DEFAULT_BASE_URL = 'http://127.0.0.1:8080';
const ROUTE = '/api/strata-panel/metrics';

export const inject = ['webServer'];

const MAX_BASE_URL_LEN = 500;
const CACHE_MAX_ENTRIES = 8;
/** Refuse upstream bodies larger than this (defense against a misconfigured or hostile target). */
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_TIMEOUT_MS = 60000;
const MAX_CACHE_MS = 60000;

/** Accept only http(s) URLs; reject anything else (the proxy stays closed to other schemes). Exported for tests. */
export function normalizeBaseUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed) || trimmed.length > MAX_BASE_URL_LEN) return null;
  return trimmed;
}

export function apply(ctx, config) {
  const configured = config?.baseUrl ? normalizeBaseUrl(config.baseUrl) : null;
  if (config?.baseUrl && !configured) {
    console.warn('[strata-panel] invalid baseUrl in config; falling back to the default address');
  }
  const baseUrl = configured || DEFAULT_BASE_URL;
  const apiKey = config?.apiKey ? String(config.apiKey) : '';
  const timeoutMs = Math.min(MAX_TIMEOUT_MS,
    Number(config?.timeoutMs) > 0 ? Number(config.timeoutMs) : 5000);
  const cacheMs = Math.min(MAX_CACHE_MS,
    Number(config?.cacheMs) >= 0 ? Number(config.cacheMs) : 800);
  // Runtime baseUrl overrides widen the proxy's reach; allow deployments to
  // close that surface entirely (the configured address keeps working).
  const allowOverride = config?.allowBaseUrlOverride !== false;

  /** Successful upstream responses keyed by target URL, shared across pollers. */
  const cache = new Map();

  /** Reads the response body with a hard size cap; null when too large. */
  async function readBodyCapped(response) {
    const declared = Number(response.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
    if (!response.body || typeof response.body.getReader !== 'function') {
      const text = await response.text();
      return text.length > MAX_BODY_BYTES ? null : text;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString('utf8');
  }

  async function upstream(base, search) {
    const key = base + search;
    const now = Date.now();
    const cached = cache.get(key);
    if (!search && cached && now - cached.at < cacheMs) return cached;
    const headers = { accept: 'application/json' };
    // The configured apiKey goes only to the configured default address, so a
    // runtime baseUrl override cannot leak it to an arbitrary host.
    if (apiKey && base === baseUrl) headers.authorization = `Bearer ${apiKey}`;
    const response = await fetch(`${base}/metrics${search}`, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await readBodyCapped(response);
    if (body === null) {
      return {
        at: Date.now(),
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'response_too_large',
          message: `response exceeds ${MAX_BODY_BYTES} bytes`,
          baseUrl: base,
        }),
      };
    }
    const entry = {
      at: Date.now(),
      status: response.status,
      contentType: response.headers.get('content-type') || 'application/json',
      body,
    };
    // Cache successes only; a failure must not mask the next recovery.
    if (response.ok && cacheMs > 0) {
      cache.set(key, entry);
      if (cache.size > CACHE_MAX_ENTRIES) {
        cache.delete(cache.keys().next().value);
      }
    }
    return entry;
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: async (req, res) => {
      // Forward only the documented `requests` selector and a validated
      // per-client `baseUrl` override; ignore or reject everything else.
      let search = '';
      let base = baseUrl;
      try {
        const url = new URL(req.url, 'http://strata-panel.placeholder');
        const requests = url.searchParams.get('requests');
        // Whitelist the value too: `all` or a bounded count (the server keeps
        // at most 500 records); anything else is dropped.
        if (requests === 'all'
          || (/^\d{1,3}$/.test(requests) && Number(requests) >= 1 && Number(requests) <= 500)) {
          search = `?requests=${encodeURIComponent(requests)}`;
        }
        const custom = url.searchParams.get('baseUrl');
        if (custom !== null) {
          if (!allowOverride) {
            res.writeHead(400, {
              'content-type': 'application/json',
              'cache-control': 'no-store',
            });
            res.end(JSON.stringify({
              error: 'override_disabled',
              message: 'baseUrl override is disabled (allowBaseUrlOverride)',
            }));
            return;
          }
          const normalized = normalizeBaseUrl(custom);
          if (!normalized) {
            res.writeHead(400, {
              'content-type': 'application/json',
              'cache-control': 'no-store',
            });
            res.end(JSON.stringify({
              error: 'invalid_baseUrl',
              message: 'baseUrl must be an http(s) URL',
            }));
            return;
          }
          base = normalized;
        }
      } catch {
        // Malformed URL: fall back to the configured default.
      }
      try {
        const entry = await upstream(base, search);
        res.writeHead(entry.status, {
          'content-type': entry.contentType,
          'cache-control': 'no-store',
        });
        res.end(entry.body);
      } catch (error) {
        const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
        const message = timedOut
          ? `strata request timed out after ${timeoutMs}ms`
          : String((error && error.message) || error);
        res.writeHead(502, {
          'content-type': 'application/json',
          'cache-control': 'no-store',
        });
        res.end(JSON.stringify({ error: 'strata_unreachable', message, baseUrl: base }));
      }
    },
  }), 'strata-panel: metrics route');
}
