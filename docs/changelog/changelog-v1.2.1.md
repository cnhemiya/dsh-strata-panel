# Changelog · v1.2.1（2026-12-17）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为文档与
措辞修订版：详情面板硬件区措辞对齐（AC-07）、仓库门面 README（中英）优化、全仓术语统一；
代理边界、轮询缓存与多语言管线无变化。

### 变更

- **详情面板硬件区标签**（AC-07）：「CPU」改为「CPU利用率」（英文 `CPU usage`，与「GPU 利用率 /
  GPU usage」措辞对齐）；状态条 meta 项不变。详情面板截图 `assets/images/panel.png` 已重截为
  新形态（OPEN-02 收口，见已解决台账）
- **详情面板累计统计标签（中文）**（AC-08）：「Prompt tokens」/「输出 tokens」改为「提示词词元」/
  「输出词元」（tokens→词元 术语统一）；英文界面字符串不变。详情面板截图已重截为新形态
  （OPEN-03 收口，见已解决台账）
- **README 仓库门面（中英）**：新增许可证徽章（MulanPSL-2）；发版记录链接改指目录级
  `docs/changelog/`；安装节补前置条件；开发表补语法检查命令
- **术语统一**：「监视面板」统一为「监控面板」（README 中文版与 AGENTS.md 项目概述）；
  状态灯灰色含义精确为「加载中或未加载」（与手册颜色表对齐）

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

---

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a docs-and-wording
revision: the detail-panel hardware label is aligned (AC-07), the repo-front READMEs (Chinese and
English) are polished, and terminology is unified across the repo; the proxy boundary, polling
cache, and i18n pipeline are unchanged.

### Changed

- **Detail-panel hardware label** (AC-07): "CPU" becomes "CPU利用率" (English `CPU usage`, aligned
  with the "GPU usage" wording); the status-bar meta item is unchanged. The detail-panel screenshot
  `assets/images/panel.png` is re-captured in the new form (OPEN-02 closed; see the resolved ledger)
- **Detail-panel totals labels, Chinese** (AC-08): "Prompt tokens" / "输出 tokens" become
  "提示词词元" / "输出词元" (tokens→word-token terminology unification); the English UI strings are
  unchanged. The detail-panel screenshot is re-captured in the new form (OPEN-03 closed; see the
  resolved ledger)
- **README repo front (Chinese and English)**: added the license badge (MulanPSL-2); the release-notes
  link now points to the `docs/changelog/` directory; prerequisites added to the install section;
  the syntax-check command added to the development table
- **Terminology unification**: "监视面板" unified to "监控面板" (the Chinese README and the AGENTS.md
  project overview); the gray status lamp now reads "loading or not loaded", matching the manual's
  color table

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)