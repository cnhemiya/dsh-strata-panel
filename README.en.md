# Strata Monitor Panel (dsh-strata-panel)

Language: [中文](README.md) | [English](README.en.md) · [GitHub](https://github.com/cnhemiya/dsh-strata-panel)

[![Version](https://img.shields.io/badge/version-1.2.7-blue)](docs/changelog/changelog-v1.2.7.md) [![License: MulanPSL-2](https://img.shields.io/badge/License-MulanPSL--2-blue)](LICENSE) [![DSH](https://img.shields.io/badge/DSH-%E2%89%A50.3.0--rc.4-green)](https://github.com/deepseek-ai/deepseek-harness)

A DSH (DeepSeek Harness) Web plugin that adds a **Strata Monitor panel** below the composer:
a resident status strip plus an upward-opening detail panel with live model, request, decode-speed,
GPU, and totals information from your Strata inference server. Plain JS ESM, zero runtime dependencies;
read-only monitoring — it never sends control commands.

![Strata status bar](assets/images/status-bar.png)

![Strata detail panel](assets/images/panel.png)

## Features

- **Status bar**: status lamp (yellow = running, green = idle, red = offline, gray = loading or
  not loaded), state text, and a configurable meta area (decode speed / queued / GPU usage / GPU
  memory / temperature / CPU / memory / model name / request count / prefill)
- **Detail panel**: engine, current request (with context usage), totals, hardware, tok/s and GPU
  trends, last 8 requests; opens upward as an overlay so the composer never moves; Escape / outside
  click to close
- **Options**: interface language (follow system / Chinese / English), Strata address override, bar
  and panel widths, status-bar display toggles; persisted per browser
- **Read-only proxy**: the Strata server sends no CORS headers, so the Host half proxies
  `GET /metrics` over a same-origin DSH web route; parameter whitelists, apiKey guard, 8 MiB response
  cap

## Install

Prerequisites: DSH (web UI) is installed, and the DSH host can reach your Strata Monitor server.

### Plugin management (local directory)

1. Add this directory through DSH's plugin management (local-directory install via
   `plugin_manager`'s `install_bundle`)
2. It is enabled by default; the strip appears below the composer

### Install from source

```bash
# Clone the source and install it into a profile (directory-link install)
git clone https://github.com/cnhemiya/dsh-strata-panel.git dsh-strata-panel
dsh plugin --profile web add ./dsh-strata-panel

# Or install straight from GitHub (no clone needed):
dsh plugin --profile web add github:cnhemiya/dsh-strata-panel
```

> Note: the profile name is customizable — the example uses `web` (the most common
> profile); substitute another profile name as needed.
> This repository is an open-source project (MulanPSL-2); the URL and clone
> command are public information.

**Applying changes**: plugin code or `cordis.patch.yml` changes require a **DSH restart**;
UI-only changes need a page refresh.

## Usage

See the user manual for the interface walkthrough, option settings, and troubleshooting:
[English](docs/manual/manual.en.md) · [中文](docs/manual/manual.md).

## Configuration

The `strata-panel` row of `cordis.patch.yml` (restart DSH after changes):

| Key | Default | Meaning |
| :-- | :-- | :-- |
| `baseUrl` | `http://127.0.0.1:8080` | Strata server address; set it to your deployment |
| `apiKey` | empty | Set when Strata has an api_key |
| `timeoutMs` | `5000` | Per-request timeout (cap 60000) |
| `cacheMs` | `800` | Success cache duration (`0` disables, cap 60000) |
| `allowBaseUrlOverride` | `true` | Allow the in-panel address override |

## Development

| Task | Command |
|---|---|
| Tests | `npm test` (node:test, 62 tests) |
| Regenerate strings | `npm run build:locale` (required after editing the `ui` key of `locale/{zh,en}.json`) |
| Documentation checks | `npm run doc:guard` |
| Syntax check | `node --check client.js && node --check index.js` |

Layout: `index.js` (Host proxy) · `client.js` (Client UI; its embedded string block is generated) ·
`locale/` (`meta` plugin metadata + `ui` source of UI strings) · `test/` · `docs/spec/` (spec volumes) · `scripts/`.

## Documentation

- [SPEC.md](SPEC.md) — spec index (contracts / changes / known limitations / ledger)
- [AGENTS.md](AGENTS.md) — AI session entry point
- [docs/DETAIL.md](docs/DETAIL.md) — product and technical documentation
- [docs/manual/manual.en.md](docs/manual/manual.en.md) — user manual ([中文](docs/manual/manual.md))
- [docs/changelog/](docs/changelog/) — release notes
- [docs/references/strata-api.md](docs/references/strata-api.md) — Strata server API reference

## License

[MulanPSL-2](LICENSE) (Mulan Permissive Software License, Version 2)
