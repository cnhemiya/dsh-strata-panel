# Changelog 规约

> [← 返回 SPEC 索引](../../SPEC.md) · 发版或写/更新 changelog 时读本篇。

## 文件与命名

- 路径：`docs/changelog/changelog-v<版本>.md`，一版一文件，历史卷留目录；当前版本卷与
  `package.json` `version` 一致
- 每卷标题与文件名自洽，且目录内必须存在与 package.json 当前版本一致的卷（缺当前卷视为
  发版未完成；历史卷豁免对账，判据见 `scripts/doc_guard.js`）

## 语言与结构

- **上半中文、下半英文**，两半内容对称（同一事实两种表述，不是翻译堆叠）
- 每半固定小节：`概述` / `新增`（后续版本按 `新增 / 变更 / 修复 / 移除` 取舍）/ `安全`（有安全
  相关改动时）/ `已知限制` / `许可证`；首版（v1.0.0）为模板基准
- `概述` 一段话：插件定位 + 架构要点，不复述功能清单

## 内容纪律

- 引用规范编号（`C-xx` / `AC-xx` / `KL-xx` / `OPEN-xx`）**不复述内容**
  （编号只在定义处展开一次，见 SPEC.md"取号规则"与 documentation-rules"复述即漂移"）；
  破坏点必须挂 `AC-xx` 链接
- 只写**已验证**的事实；未复验的改动不写"已完成"，写进未解决台账的 OPEN
- 数字（用例数等）必须与实测一致——`npm run doc:guard` 会对账 "N 例" 与真实测试计数
- 已知限制小节指向 `docs/spec/known-limitations.md` 与台账两分册，不另立清单

## 发版动作（顺序）

1. 写 `docs/changelog/changelog-v<版本>.md`
2. 更新 `package.json` `version` 与 `SPEC.md` 当前基线（版本 + changelog 登记行）
3. `npm test` 与 `npm run doc:guard` 全绿后才算发版完成
4. git 引入后：附注 tag `v<版本>`（`git tag -a`），changelog 作为 tag 说明来源

## 登记

changelog 目录在 `SPEC.md` 当前基线登记；新增 changelog 文件无需改索引（目录级登记即可）。
