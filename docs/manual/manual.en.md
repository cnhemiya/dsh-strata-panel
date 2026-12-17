# Strata Monitor Panel — User Manual

Version v1.2.2 · For DSH Web GUI users. Technical details: [docs/DETAIL.md](../DETAIL.md); the spec
system: [SPEC.md](../../SPEC.md). The Chinese manual: [manual.md](manual.md).

## 1. What this is

A **Strata Terminal monitor strip** lives below the DSH composer; clicking it opens an upward detail
panel with live status of your Strata inference server: model, current request, decode speed, GPU
usage, totals, and recent requests. Read-only — it never sends control commands.

![Strata status bar](../../assets/images/status-bar.png)

![Strata detail panel](../../assets/images/panel.png)

## 2. Install and enable

1. Add/install this plugin directory through DSH's plugin management (local-directory install);
   for source install (git clone + `dsh plugin add`) see the Install section of the
   [README](../../README.en.md)
2. It is enabled by default; the strip appears below the composer
3. Applying changes: **plugin code or `cordis.patch.yml` changes require a DSH restart**; UI-only
   changes need a page refresh

## 3. Status bar

| Element | Meaning |
| :-- | :-- |
| Status lamp | See the color table below |
| Strata | Fixed brand label |
| State text | Idle / Reading prompt / Generating / Queued / Unloaded / Loading / Strata unreachable |
| Meta area | Configurable: decode speed, queued, GPU usage, GPU memory, GPU temperature, CPU, memory used, model name, request count, prefill speed (see Options) |
| Expand arrow | Equivalent to clicking the whole bar |

Status lamp colors:

| Color | Meaning |
| :-- | :-- |
| Yellow | Running: reading the prompt, generating, or queued requests |
| Green | Idle |
| Red | Strata unreachable (offline) |
| Gray | Loading, or the model is not loaded |

**Interaction**: click anywhere on the bar (or the arrow) to expand/collapse; `Escape` or an outside
click collapses; focus moves into the panel on open and returns to the bar on close (keyboard and
screen-reader reachable). The composer never moves when the panel opens.

## 4. Detail panel

An upward-opening overlay anchored to the right edge of the composer area. Sections:

| Section | Fields |
| :-- | :-- |
| Engine | Model, context length, KV cache, engine version, speculative decoding (spec / MTP) |
| Current request | State, prompt tokens, context usage (percent of max_context + meter), generated/limit, elapsed, decode speed, prefill speed, cache reuse |
| Totals | Requests, prompt tokens, output tokens, prefix reuse, draft acceptance, average decode |
| Hardware | GPU usage, VRAM, GPU temperature, GPU power, CPU usage, memory used |
| Trends | Last minute of tok/s and GPU usage sparklines (current value in the label) |
| Recent requests | Last 8: time, duration, prompt (cached reuse in parentheses), output, tok/s, hit rate, finish reason (localized) |

While offline the panel shows an amber banner: "Disconnected; showing the last successful data" —
stale data is never presented as current.

## 5. Options

The "Options" button at the panel's top right opens the settings area (the button reads "Done" while
open):

- **Language**: Follow system (default) / Chinese / English. "Follow system" shows English when the
  host is English and falls back to Chinese for every other host language; a manual choice applies
  immediately and is remembered per browser
- **Strata address**: enter an `http(s)://…` URL to override the data source; empty = the server
  configuration. Non-http(s) values or over 500 characters are rejected and reverted. Note: the
  plugin's configured apiKey is never sent to an override address
- **Widths**: bar 160–640 px (default 300), panel 320–960 px (default 560); committed on blur, Enter,
  or the spin buttons
- **Shown in the status bar**: toggles for the meta area; decode speed, queued count, and GPU usage
  are on by default

All settings are stored per browser in localStorage; clearing this site's data restores defaults.

## 6. Data and boundaries

- Data comes from Strata's read-only `GET /metrics`; polling is 2.5 s collapsed / 1 s expanded and
  **pauses in hidden tabs**, resuming immediately when visible
- Read-only: no load/unload controls, no request-content collection
- Requests are proxied through the DSH web server (the Strata server sends no CORS headers, so the
  browser cannot fetch it directly)

## 7. Troubleshooting

| Symptom | Cause and fix |
| :-- | :-- |
| Red lamp "Strata unreachable" | Server down, wrong address, or different network; check the address in Options or confirm the Strata service is running |
| "Authentication failed (401)" | Strata has an api_key but the plugin config does not; set `apiKey` in `cordis.patch.yml` and restart |
| "Invalid address" | The address must start with http/https and stay within 500 characters; the input reverts automatically |
| "The response body is too large" | The target is not a Strata server (it returned oversized content); check the address |
| Data not updating | Hidden tabs pause polling (resume on return); a stale banner means you are currently offline |
| The strip is missing | Refresh the page first; if still absent check the plugin is enabled; plugin code changes apply fully only after a DSH restart |
| Address override not working | Check that `allowBaseUrlOverride` is not `false` (overrides are then refused); or the address was invalid and reverted |

## 8. Server address configuration (administrators)

The `strata-panel` row of `cordis.patch.yml` (restart DSH after changes):

| Key | Default | Meaning |
| :-- | :-- | :-- |
| `baseUrl` | `http://127.0.0.1:8080` | Strata server address; set it to your deployment |
| `apiKey` | empty | Set when Strata has an api_key |
| `timeoutMs` | `5000` | Per-request timeout (cap 60000) |
| `cacheMs` | `800` | Success cache duration, `0` disables (cap 60000) |
| `allowBaseUrlOverride` | `true` | Allow the in-panel address override; set `false` to close that surface |

## 9. FAQ

**Q: Why is "Decode speed" empty when idle?**
A: `tok/s` exists only while generating; an empty meta slot while idle is normal. Prefill speed shows
the latest mean likewise.

**Q: How do I reset all settings?**
A: Clear this site's browser data, or delete only the localStorage keys prefixed
`@local/dsh-strata-panel`.

**Q: Other interface languages?**
A: Chinese and English today; "Follow system" chooses between these two and falls back to Chinese for
every other host language.

**Q: Does it collect my conversation content?**
A: No. It reads only Strata monitoring metrics (token counts, rates, hardware usage); request bodies
are never touched.
