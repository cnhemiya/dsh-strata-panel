# Changelog · v1.2.6（2026-12-22）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为补丁版：
新增截图降采样开发工具、整合界面字符串来源至单文件、完成一轮全仓文档审查修复；代理边界、轮询缓存
与运行时行为均无变化（界面字符串内容不变，仅来源路径移动）。

### 新增

- **截图降采样工具** `scripts/downsample_image.py`：LANCZOS 重采样至目标宽度、高度等比；开发期依赖
  Pillow，不在 `package.json` `files` 内、不随安装包分发（取舍留档见 documentation-rules「门禁」节）。
  首用将 `assets/images/panel.png` 降采样至 480 宽，使 Markdown 截图在各环境显示尺寸一致
- **忽略规则** `__pycache__/` 入 .gitignore（仓库自此含 Python 开发期脚本）

### 变更

- **locale 来源整合**：`locale/{zh,en}.json` 改为 `{ meta, ui }` 双键单文件，`locale/ui/` 目录移除；
  build-locale.js 与 doc_guard.js 改读 `ui` 键，client.js 内嵌块内容不变（契约 C-04 管线同步）
- **截图收敛**：`assets/images/panel.png` 1265×1074 → 480×408（228KB → 94KB）
- **文档审查修复**：doc_guard §7c 台账状态词门禁改扫未解决/已解决两分册（拆分后原对账文件不存在，
  门禁曾失活）；installation.md IN-03 探针判据改为已鉴权上下文（裸 curl 被鉴权层 401 拦截不能判别
  换代）；AGENTS.md 与 documentation-rules 补登脚本与取舍

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a patch: a screenshot
downsampling dev tool is added, the UI-string sources are consolidated into single per-language
files, and a repository-wide documentation review is fixed; the proxy boundary, polling cache, and
runtime behavior are unchanged (UI-string content is unchanged; only source paths moved).

### Added

- **Screenshot downsampling tool** `scripts/downsample_image.py`: LANCZOS resampling to a target width
  with proportional height; Pillow is a dev-time dependency kept out of `package.json` `files` and thus
  out of the installed bundle (the tradeoff is recorded in documentation-rules, gate section). Its first
  use downsamples `assets/images/panel.png` to 480 wide so Markdown screenshots render at a consistent
  size across environments
- **Ignore rule** `__pycache__/` added to .gitignore (the repository now carries Python dev scripts)

### Changed

- **Locale source consolidation**: `locale/{zh,en}.json` become `{ meta, ui }` dual-key single files and
  the `locale/ui/` directory is removed; build-locale.js and doc_guard.js read the `ui` key, and the
  embedded block in client.js is unchanged in content (contract C-04 pipeline stays in sync)
- **Screenshot convergence**: `assets/images/panel.png` 1265×1074 → 480×408 (228KB → 94KB)
- **Documentation review fixes**: the doc_guard §7c ledger status-vocabulary gate now scans both ledger
  volumes (the file it reconciled ceased to exist after the split, leaving the gate dead); the
  installation.md IN-03 probe criterion moves to an authenticated context (plain curl is intercepted by
  the auth layer with 401 and cannot distinguish module generations); AGENTS.md and
  documentation-rules register the script and the tradeoff

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)