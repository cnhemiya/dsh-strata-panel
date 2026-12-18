# Changelog · v1.2.5（2026-12-18）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为门面
调整补丁版：README（中/英）头部行调整与徽章扩容，并登记 AC-13 规范条目；代理边界、轮询缓存、
多语言管线与界面字符串均无变化。

### 变更

- **README 门面头部**（中/英）：语言行去掉版本声明，仅保留语言链接与 GitHub 链接；徽章行由
  仅许可证一枚扩为三枚——版本（链接当前 changelog 卷）、开源许可证、DSH 环境要求
  （≥0.3.0-rc.4，取运行中 DSH 实测版本）
- **规范登记**：AC-13（全仓产品名称写法统一）登记入 behavior-changes 分册
- 无 UI 字符串（locale/ui/）与运行时行为变化；代理仍只读 `GET /metrics`（契约 C-01）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a facade-adjustment patch:
the README (zh/en) header line is adjusted and the badge row is expanded, and the AC-13 spec entry is
registered; the proxy boundary, polling cache, i18n pipeline, and UI strings are unchanged.

### Changed

- **README facade header** (zh/en): the language line drops the version declaration and keeps only the
  language links and the GitHub link; the badge row grows from the license badge alone to three badges
  — version (linked to the current changelog volume), license, and DSH environment requirement
  (≥0.3.0-rc.4, the measured version of the running DSH)
- **Spec registration**: AC-13 (repository-wide product naming) registered in the behavior-changes
  volume
- No UI-string or runtime-behavior change; the proxy remains read-only `GET /metrics` (contract C-01)

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)