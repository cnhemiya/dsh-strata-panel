# Changelog · v1.2.8（2026-12-22）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为补丁版：
状态条截图降采样至 480 宽，与详情面板截图的显示尺寸基线对齐；代理边界、轮询缓存、多语言管线与
运行时行为均无变化。

### 变更

- **截图收敛**：`assets/images/status-bar.png` 620×64 → 480×50（12381 → 14593 字节），与
  `assets/images/panel.png` 的 480 宽显示基线对齐；字节数略升为 LANCZOS 抗锯齿噪声所致，属预期
- 无 UI 字符串与运行时行为变化；代理仍只读 `GET /metrics`（契约 C-01）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a patch: the status-bar
screenshot is downsampled to 480 wide, aligning its display-size baseline with the detail-panel
screenshot; the proxy boundary, polling cache, i18n pipeline, and runtime behavior are unchanged.

### Changed

- **Screenshot convergence**: `assets/images/status-bar.png` 620×64 → 480×50 (12381 → 14593 bytes),
  aligned with the 480-wide display baseline of `assets/images/panel.png`; the slight byte growth is LANCZOS
  anti-aliasing noise and is expected
- No UI-string or runtime-behavior change; the proxy remains read-only `GET /metrics` (contract C-01)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)