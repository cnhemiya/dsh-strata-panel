# Changelog · v1.2.7（2026-12-22）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为补丁版：
截图路径清单由维护者本人调整，并把该文件的维护权归属登记进规范；代理边界、轮询缓存、多语言管线
与运行时行为均无变化。

### 变更

- **截图清单调整**：`screenshots.json` 条目排序与去尾换行，由维护者本人修改（AI 代为提交）
- **规范登记**：`screenshots.json` 维护权归用户本人、AI 不代改，登记入 AGENTS.md Never 规则与
  documentation-rules「截图规则」（增删截图时只提醒用户更新）
- 无 UI 字符串与运行时行为变化；代理仍只读 `GET /metrics`（契约 C-01）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a patch: the screenshot path
list is adjusted by its maintainer, and the file's ownership is registered in the spec; the proxy
boundary, polling cache, i18n pipeline, and runtime behavior are unchanged.

### Changed

- **Screenshot list adjustment**: entry order and trailing-newline removal in `screenshots.json`,
  edited by the maintainer themselves (committed by the AI on their behalf)
- **Spec registration**: `screenshots.json` is owned by the user and the AI must not edit it;
  registered in the AGENTS.md Never rules and the documentation-rules screenshot section (adding or
  removing screenshots only reminds the user to update the list)
- No UI-string or runtime-behavior change; the proxy remains read-only `GET /metrics` (contract C-01)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)