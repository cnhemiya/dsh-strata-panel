# Changelog · v1.2.0（2026-12-13）

> [← 返回 SPEC 索引](../../SPEC.md)

## 中文

### 概述

dsh-strata-panel 是 DSH（DeepSeek Harness）Web 插件：Host 半把 Strata 的只读 `GET /metrics` 代理为
DSH Web 同源路由，Client 半在 composer dock 渲染状态条与向上展开的浮层详情面板。本版本为视觉对齐
版本：状态条从右对齐卡片形态改为宿主状态栏插件的药丸形态，在居中 dock 行内与内置 StatsPills /
ContextMeter 并排；规范体系登记该视觉变更与皮肤判据（AC-06 / CS-11）；代理边界、轮询缓存与
多语言管线无变化。

### 变更

- **状态条视觉形态**：由 36px 高、带边框、带背景层与阴影的右对齐卡片，改为宿主状态栏插件药丸形态
  （透明底、无边框、无阴影，悬停/展开取交互背景），在居中 dock 行内与 StatsPills / ContextMeter
  并排（AC-06，判据 CS-11）；收起态截图 `assets/images/status-bar.png` 更新为新形态实机截图
- **规范登记**：`docs/spec/behavior-changes.md` 登记视觉变更（AC-06），`docs/spec/code-standards.md`
  新增状态条皮肤判据（CS-11）；`docs/DETAIL.md` 补视觉形态说明并链接两个编号

### 已知限制

本版本无新增限制；既有限制见 docs/spec/known-limitations.md 与台账两分册（unresolved / resolved）。

### 许可证

MulanPSL-2（木兰宽松许可证第2版）

---

## English

### Overview

dsh-strata-panel is a DSH (DeepSeek Harness) Web plugin: the Host half proxies Strata's read-only
`GET /metrics` over a same-origin DSH web route, and the Client half renders a status bar plus an
upward-opening overlay detail panel in the composer dock. This release is a visual-alignment
release: the status bar switches from a right-aligned card form to the host status-bar plugin pill
form, sitting inline with the built-in StatsPills / ContextMeter in the centered dock row; the spec
system registers the visual change and its skin criteria (AC-06 / CS-11); the proxy boundary,
polling cache, and i18n pipeline are unchanged.

### Changed

- **Status-bar visual form**: from a 36px-tall right-aligned card with border, background layer and
  shadow, to the host status-bar plugin pill form (transparent, borderless, shadowless, interactive
  background on hover/expanded), sitting inline with StatsPills / ContextMeter in the centered dock
  row (AC-06, criteria CS-11); the collapsed-state screenshot `assets/images/status-bar.png` is
  replaced with a post-change light-theme capture
- **Spec registration**: the visual change is registered in `docs/spec/behavior-changes.md` (AC-06),
  the status-bar skin criteria added in `docs/spec/code-standards.md` (CS-11); `docs/DETAIL.md`
  gains a visual-form note linking both identifiers

### Known limitations

No new limitations added; see docs/spec/known-limitations.md and the two ledger volumes
(unresolved / resolved) for existing ones.

### License

MulanPSL-2 (Mulan Permissive Software License, Version 2)