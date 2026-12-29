# AGENTS.md

## 项目概述

DSH（DeepSeek Harness）Web 插件：**Strata Monitor 监控面板**。纯 JS ESM、零运行时依赖；
Host 半把 Strata 的只读 `/metrics` 代理为 DSH Web 同源路由（Strata 不发 CORS 头，浏览器不能直连），
Client 半在 composer dock 渲染状态条 + 向上浮层详情面板。以目录链接方式装入 DSH profile。

## 快速开始

| 操作 | 命令 |
|---|---|
| 测试 | `npm test`（node:test，当前 64 例） |
| 界面字符串生成 | `npm run build:locale`（改 `locale/{zh,en}.json` 的 `ui` 键后**必须**跑） |
| 文档自检 | `npm run doc:guard` |
| 语法检查 | `node --check client.js && node --check index.js` |
| 安装/更新 | `plugin_manager` 的 `install_bundle`（target = 本目录）；**Host 改动需重启 DSH，Client 改动需刷新页面** |

## 仓库结构

- `index.js` — Host 半：webServer 路由代理（改动需重启 DSH 生效）
- `client.js` — Client 半：浏览器模块（刷新页面生效）；**`// <ui-locales>` 块是生成产物，勿手改**
- `locale/{zh,en}.json` — 插件元信息（`meta`，Plugin Manager 用）与界面字符串来源（`ui` 键）同文件承载
- `scripts/build-locale.js` — 界面字符串校验+生成；`scripts/doc_guard.js` — 文档自检；`scripts/downsample_image.py` — 截图降采样（开发期工具，依赖 Pillow；不在 `files` 内，不随安装包分发）
- `test/` — 4 个 node:test 文件；`docs/spec/` — 规范分册；`docs/DETAIL.md` — 产品文档；`docs/references/strata-api.md` — Strata API 参考（字段语义与单位）
- `assets/images/` — `docs/DETAIL.md` 引用的截图（状态条 / 详情面板）；根 `screenshots.json` — 截图路径清单（人工维护）；`LICENSE` — MulanPSL-2
- 远程仓库：origin = <https://github.com/cnhemiya/dsh-strata-panel>（开源，MulanPSL-2）；gitee 镜像 = <https://gitee.com/cnhemiya/dsh-strata-panel>（推送同步规则见 Never 规则）

## Never 规则

- 不要手改 `client.js` 的 ui-locales 生成块：只改 `locale/{zh,en}.json` 的 `ui` 键再 `npm run build:locale`（测试会对账两者）
- 不要给 `client.js` 加 `import`/`require`（模块加载器仅允许 `react`/`react-dom`，同目录文件无法被引用）；不要加运行时依赖
- 不要把 Strata 控制类端点（`/load`、`/unload`、`/settings` 等）加进代理（契约 C-01）
- 不要在文档写无取数命令的绝对数字（如用例数）——`doc:guard` 会对账
- 不要写内网 IP / 用户名 / 绝对路径等机器特定信息（隐私规则 PR-01~PR-04，见 docs/spec/privacy-rules.md）
- 不要修改 `screenshots.json`：截图路径清单由用户本人维护；增删截图时只提醒用户更新，不代改
- 不要只推 origin：凡推送必同步 gitee 镜像——分支 `git push gitee main`；本次有新 tag 则一并 `git push gitee --tags`；强推（--force / --force-with-lease）照旧需用户显式授权

## 防错清单

- 改构建/生成脚本后必须验证幂等（连跑两次 `cmp` 一致）+ 全量测试；build-locale.js 曾有一版拼接丢失文件头
- 测试的 React 替身在无收集器时**不得执行** effect 回调，否则首渲染测试触发真实轮询链（定时器 + 真实 fetch）挂起整个套件
- 判断运行中 DSH 的 Host 模块新旧：已鉴权上下文的路由行为探针（见 IN-03；裸 `curl` 会被鉴权层以 401 拦截，不能判别换代），不要看进程或日志
- 写文档前先 `npm test` 取真实数字

## 工作状态与工作目录

### 状态符号约定（统一）

所有状态枚举统一写作：

- `⏳ 待处理`
- `🔄 进行中`
- `✅ 已完成`

模板中的状态字段必须使用上述带符号形式；不得只写"待处理/进行中/已完成"而不带符号。
适用范围：工作状态标志与模板中的状态字段；台账等规范内部状态列仍按 SPEC.md
维护规约的状态词表（其 `✅ 已修` 形式与本约定的完成符号对齐）。

### 工作目录与工作标志

`work/` 目录是工作目录（包含子目录），工作产物与过程文件放在其下。工作标志为单文件，
按名称区分：

| 标志文件 | 状态含义 | 谁维护 |
| :-- | :-- | :-- |
| `work/WORKING.WORK-STATUS` | 工作状态 | 人工和 AI |
| `work/REVIEW.WORK-STATUS` | 审查状态；需要更改时提交更改申请 | 人工和 AI 审查 |
| `work/COMPLETE.WORK-STATUS` | 完成状态 | **禁止 AI 自主更改**（仅人工） |

标志文件内容用上表三态的带符号形式（`⏳ 待处理` / `🔄 进行中` / `✅ 已完成`）。

## 文档导航

- `SPEC.md` — 规范索引（编号 → 分册、当前基线、维护规约）
- `docs/spec/behavior-contracts.md` — 对外契约（C）；改路由/配置/locale 管线前必读
- `docs/spec/behavior-changes.md` — 已接受变更（AC）；`docs/spec/known-limitations.md` — 有意不修（KL）
- `docs/spec/issue-ledger-unresolved.md` / `docs/spec/issue-ledger-resolved.md` — 未解决与已解决台账（OPEN/TBD/FND）
- `docs/DETAIL.md` — 功能、数据通路、配置、多语言维护、测试说明
- `docs/manual/manual.md` / `docs/manual/manual.en.md` — 使用手册（中/英）
- `README.md` / `README.en.md` — 仓库门面（中/英）
