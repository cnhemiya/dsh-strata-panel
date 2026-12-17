# Changelog · v1.2.4（2026-12-17）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为术语
统一补丁版：产品名「Strata Terminal」全仓统一为「Strata Monitor」，与仓库门面及 Plugin Manager
元信息的既有命名对齐；代理边界、轮询缓存、多语言管线与界面字符串均无变化。

### 变更

- **全仓术语统一**：「Strata Terminal」改为「Strata Monitor」，覆盖 README（中/英）、AGENTS.md、
  DETAIL、手册（中/英）、strata-api 参考、index.js 与 cordis.patch.yml 注释、locale/{zh,en}.json
  插件元信息（Plugin Manager 显示）；v1.0.0 changelog 卷同步对齐新名
- 英文表述写作「Strata Monitor strip / panel」，避免 Monitor monitor 重复；上游源码路径
  `strata-src/terminal/serve/` 为真实路径，保留原样
- 无 UI 字符串（locale/ui/）与运行时行为变化；代理仍只读 `GET /metrics`（契约 C-01）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a terminology-unification
patch: the product name "Strata Terminal" is renamed to "Strata Monitor" across the whole repository,
aligning with the existing naming of the repo facade and Plugin Manager metadata; the proxy boundary,
polling cache, i18n pipeline, and UI strings are unchanged.

### Changed

- **Repository-wide terminology**: "Strata Terminal" becomes "Strata Monitor", covering the READMEs
  (zh/en), AGENTS.md, DETAIL, the user manuals (zh/en), the Strata API reference, the comments in
  index.js and cordis.patch.yml, and the plugin metadata in locale/{zh,en}.json (Plugin Manager
  display); the v1.0.0 changelog volume is aligned to the new name as well
- The English phrasing reads "Strata Monitor strip / panel" to avoid a "Monitor monitor" duplication;
  the upstream source path `strata-src/terminal/serve/` is a real path and is kept as-is
- No UI-string or runtime-behavior change; the proxy remains read-only `GET /metrics` (contract C-01)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)
