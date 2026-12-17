# Changelog · v1.2.3（2026-12-17）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为中文
界面措辞统一补丁版：当前请求与最近请求的英文遗留标签全部中文化；代理边界、轮询缓存与多语言
管线无变化。

### 变更

- **当前请求标签**（AC-10）：「Prompt」改为「提示词」
- **Prefill 速率标签**（AC-11）：「Prefill 速率」改为「预填充速率」（`live.prefill` 与
  `barItem.prefill` 两键同改）
- **最近请求列头**（AC-12）：「Prompt」改为「提示词」；详情面板截图不含最近请求分区，截图未过期
  （无台账条目）
- 英文界面字符串全部不变；详情面板截图 `assets/images/panel.png` 重截覆盖 AC-10 / AC-11 的过期
  形态（OPEN-05 / OPEN-06 收口，见已解决台账）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

---

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a Chinese-wording
unification patch: the leftover English labels in the current-request and recent-request sections
are fully localized; the proxy boundary, polling cache, and i18n pipeline are unchanged.

### Changed

- **Current-request label** (AC-10): "Prompt" becomes "提示词"
- **Prefill label** (AC-11): "Prefill 速率" becomes "预填充速率" (both `live.prefill` and
  `barItem.prefill`)
- **Recent-request column header** (AC-12): "Prompt" becomes "提示词"; the detail-panel screenshot
  does not include the recent-request section, so it is not stale (no ledger entry)
- All English UI strings are unchanged; the detail-panel screenshot `assets/images/panel.png` is
  re-captured over the stale forms of AC-10 / AC-11 (OPEN-05 / OPEN-06 closed; see the resolved
  ledger)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)