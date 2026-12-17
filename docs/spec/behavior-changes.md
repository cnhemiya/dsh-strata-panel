# 行为变更（AC）

> [← 返回 SPEC 索引](../../SPEC.md) · 已接受的对外变更；破坏点附调用方自查方法。

| 编号 | 影响接口 | 变更前 | 变更后 | 破坏点 | 关联 |
| :-- | :-- | :-- | :-- | :-- | :-- |
| AC-01 | 状态条默认显示内容 | 模型名、请求数、GPU 温度常驻显示 | 默认仅解码速率、排队数、GPU 利用率；其余内容（含模型名）在选项"状态栏显示"中勾选 | 期望模型名常驻的用户需在选项中开启；自查：无外部调用方，纯 UI 取舍 | — |
| AC-02 | 详情面板展开方式 | 插入文档流向下展开，推动输入框上移 | 向上展开的 fixed 浮层（`ReactDOM.createPortal` 到 body，锚定 dock 行右缘），输入框位置不变；Esc/外部点击关闭 | 浮层依赖 `react-dom` 的 `createPortal`（宿主模块表提供）；自查：`grep -n "createPortal" client.js` 存在且 `require('react-dom')` | — |
| AC-03 | 默认 `baseUrl` | 无统一默认（初版默认指向开发者的部署地址，具体值从略） | `http://127.0.0.1:8080`（strata-api.md 文档默认监听） | **未显式配置 baseUrl 的部署会失联**；自查：`grep -n "baseUrl" cordis.patch.yml` 确认已改为实际部署地址 | OPEN-01 |
| AC-04 | 设置入口 | 宽度/地址常驻展开面板顶部 | 收敛进"选项"按钮区（打开后按钮显示"完成"），并新增语言与状态栏显示项 | 无（纯增量）；自查：展开面板点"选项"可见全部设置 | — |
| AC-05 | 语言解析 | 面板界面字符串完全跟随宿主 locale（仅注册 zh/en，其他语言回退不确定） | 插件自治：auto 时宿主英文→英文、**其余语言一律回退中文**；可手动锁定 zh/en（localStorage 持久化） | 宿主为日/德等语言的用户看到的插件界面字符串是中文而非宿主语言（有意，见 KL-06） | KL-06 |
| AC-06 | 状态条视觉形态 | 右对齐卡片形态：36px 高、1px 边框、`bg-layer-1` 背景、面板阴影 | 宿主状态栏插件药丸形态（透明底、无边框、无阴影），收缩包裹、在居中 dock 行内与 StatsPills / ContextMeter 并排；皮肤令牌判据见 CS-11 | 无外部调用方，纯视觉；习惯右对齐卡片形态的用户需适应新形态；自查：截图 `assets/images/status-bar.png` | CS-11 |
| AC-07 | 详情面板硬件区标签 | 「CPU」 | 「CPU利用率」（英文 `CPU usage`，与「GPU 利用率 / GPU usage」措辞对齐）；状态条 meta 项 `barItem.cpu` 不变 | 无（纯措辞变更，无外部调用方）；自查：展开详情面板看硬件区，或 `grep -n "hw.cpu" locale/ui/zh.json` | OPEN-02 |
| AC-08 | 详情面板累计统计标签（中文） | 「Prompt tokens」「输出 tokens」 | 「提示词词元」「输出词元」（tokens→词元 术语统一；英文界面字符串与 `live.prompt` / `req.prompt` 的「Prompt」标签不变） | 无（纯中文措辞变更，无外部调用方）；自查：展开详情面板看累计统计区，或 `grep -n "totals.promptTokens" locale/ui/zh.json` | OPEN-03 |
| AC-09 | 详情面板硬件区标签空格 | 「CPU利用率」 | 「CPU 利用率」（与「GPU 利用率」及英文 `CPU usage` 的空格风格对齐） | 无（纯措辞变更，无外部调用方）；自查：展开详情面板看硬件区，或 `grep -n "hw.cpu" locale/ui/zh.json` | OPEN-04 |
| AC-10 | 详情面板当前请求标签 | 「Prompt」 | 「提示词」（中文界面；英文 `Prompt` 与最近请求列 `req.prompt` 的「Prompt」不变） | 无（纯措辞变更，无外部调用方）；自查：展开详情面板看当前请求区，或 `grep -n "live.prompt" locale/ui/zh.json` | OPEN-05 |
| AC-11 | Prefill 速率标签（中文） | 「Prefill 速率」 | 「预填充速率」（`live.prefill` 与 `barItem.prefill` 两键同改；英文 `Prefill speed` 不变） | 无（纯措辞变更，无外部调用方）；自查：展开详情面板看当前请求区，或 `grep -n "live.prefill" locale/ui/zh.json` | OPEN-06 |
| AC-12 | 最近请求列头 | 「Prompt」 | 「提示词」（中文界面；英文 `Prompt` 不变） | 无（纯措辞变更，无外部调用方）；自查：展开详情面板看最近请求列头，或 `grep -n "req.prompt" locale/ui/zh.json` | — |
| AC-13 | 全仓产品名称写法（文档、注释、Plugin Manager 元信息） | 「Strata Terminal」（README 正文、AGENTS.md、DETAIL、手册、strata-api 参考、index.js / cordis.patch.yml 注释、`locale/{zh,en}.json` 元信息、v1.0.0 changelog 残留旧称） | 「Strata Monitor」（英文写作 Strata Monitor strip / panel；上游源码路径 `strata-src/terminal/serve/` 为真实路径保留原样）；UI 字符串与运行时行为不变 | 无（纯术语变更，无外部调用方）；自查：`grep -rn "Strata Terminal" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=changelog .` 输出为空 | — |
