# Changelog · v1.2.2（2026-12-17）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为措辞
对齐补丁版：详情面板硬件区标签补空格，与全界面空格风格统一；代理边界、轮询缓存与多语言管线
无变化。

### 变更

- **硬件区标签空格**（AC-09）：「CPU利用率」改为「CPU 利用率」（与「GPU 利用率」及英文
  `CPU usage` 的空格风格对齐）；详情面板截图 `assets/images/panel.png` 已重截为新形态
  （OPEN-04 收口，见已解决台账）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

---

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a wording-alignment patch:
the hardware-area label gains a space to match the overall spacing style; the proxy boundary,
polling cache, and i18n pipeline are unchanged.

### Changed

- **Hardware-area label spacing** (AC-09): "CPU利用率" becomes "CPU 利用率" (aligned with the spacing
  of "GPU 利用率" and the English `CPU usage`); the detail-panel screenshot
  `assets/images/panel.png` is re-captured in the new form (OPEN-04 closed; see the resolved ledger)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)