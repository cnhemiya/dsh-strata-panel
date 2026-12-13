# Changelog · v1.1.0（2026-12-13）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为修复版：
收光亮色主题下详情面板上下文占用进度条的观感缺陷（已解决台账 FND-03），并为该进度条补上样式表与
DOM 槽位两层回归锁；代理边界、轮询缓存与多语言管线无变化。

### 修复

- **亮色主题上下文占用进度条**：`.spMeter` 轨道原用 `--dsw-alias-bg-layer-2`，而亮色主题下
  layer-1/2/3 令牌均为纯白、轨道不可见，填充色 `--dsw-alias-brand-primary` 亮色下近黑，
  "上下文占用"与"已生成"两行之间只剩黑色短条、观感如黑色间隔；轨道改用双主题均可见的
  `--dsw-alias-border-l3`（FND-03）
- **回归锁**：`test/client.test.js` 新增两例——一例锁定注入样式表中 meter 轨道令牌不得为
  layer 令牌，一例锁定 meter 的 DOM 槽位（usage 已知才渲染、wrapper 槽位、填充宽度钳制）；
  详情面板截图 `assets/images/panel.png` 更新为修复后的亮色主题实机截图

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

---

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a fix release: it repairs
the light-theme context-usage meter appearance defect (resolved ledger FND-03) and locks the meter
at stylesheet and DOM-slot level; the proxy boundary, polling cache, and i18n pipeline are unchanged.

### Fixed

- **Light-theme context-usage meter**: the `.spMeter` track used `--dsw-alias-bg-layer-2`, which is
  pure white in the light theme (layer-1/2/3 tokens all resolve to white) while the
  `--dsw-alias-brand-primary` fill is near-black there, leaving a stray black bar between the
  "context usage" and "generated" rows; the track now uses `--dsw-alias-border-l3`, visible in both
  themes (FND-03)
- **Regression locks**: two new cases in `test/client.test.js` — one pins the injected stylesheet's
  meter-track token away from layer tokens, the other pins the meter's DOM slot (rendered only when
  usage is known, wrapper slot, clamped fill width); the detail-panel screenshot
  `assets/images/panel.png` is replaced with the post-fix light-theme capture

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)