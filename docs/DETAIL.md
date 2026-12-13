# Strata 监控面板（dsh-strata-panel）

在 DSH Web 页面的输入框下方（`conversation.composer.dock`）常驻一条 **Strata Terminal**
监控状态条，点击整条状态栏（或右侧箭头）展开/收起详情面板，Esc 或点击面板外部收起；
面板打开时焦点移入面板（`role="dialog"`），关闭时焦点回到状态条。
数据全部来自 Strata 服务器的只读监控 API（`GET /metrics`），不涉及任何控制类端点。

面向使用者的操作手册：[中文](manual/manual.md) / [English](manual/manual.en.md)。

## 截图

收起态状态条（运行中：黄灯 + 解码速率 + GPU 利用率）：

![Strata 状态条](../assets/images/status-bar.png)

展开态详情面板（亮色主题、中文；右上角为"选项"入口）：

![Strata 详情面板](../assets/images/panel.png)

## 功能

**收起状态条**（约 2.5 秒轮询一次）：

- 状态灯：**黄 = 运行**（读取 prompt / 生成 / 排队），**绿 = 空闲**，**红 = Strata 不可达**，灰 = 加载中或模型未加载
- "Strata" 标识 + 当前状态（空闲 / 读取中 / 生成中 / 排队 / 未加载 / 加载中 / Strata 不可达）
- 生成中的实时解码速率（tok/s）、排队数、GPU 利用率
- 视觉形态沿用宿主状态栏插件的药丸皮肤（在居中 dock 行内与 StatsPills / ContextMeter
  并排）；判据见 [CS-11](spec/code-standards.md)，变更登记见
  [AC-06](spec/behavior-changes.md)

**异常呈现**：

- 曾经连接成功后断线：面板顶部显示琥珀色横幅"连接已断开，以下为最后成功获取的数据"，
  不会把过期数据当作现行数据
- 错误按类型给出可操作的提示：401 → 检查 apiKey 配置；地址非法 → 需 http/https 且 ≤500 字符；
  响应过大 → 检查目标地址；超时 → 服务器可能繁忙；连接失败 → 显示 baseUrl。
  不会直接抛 "HTTP 502" 之类的原始串；语言切换后新错误立即用新语言

**展开详情面板**：面板以浮层形式**向上展开**（portal 到 document.body 的 fixed 定位，
锚定在状态条上方），不占布局空间，输入框位置保持不变。轮询加快到约 1 秒；
浏览器标签页隐藏时暂停轮询，回到前台立即刷新：

- **引擎**：模型、上下文长度、KV 缓存类型、引擎版本、投机解码（spec / MTP）
- **当前请求**：状态、prompt tokens、上下文占用（prompt / max_context，含进度条）、
  已生成 / 上限、已用时、解码速率、prefill 速率、缓存复用
- **累计统计**：请求数、prompt / 输出 tokens、前缀复用率、MTP 草稿接受率、平均解码速率
- **硬件**：GPU 利用率、显存占用、温度、功耗、CPU、内存
- **趋势**：最近 1 分钟 `tok/s` 与 GPU 利用率的迷你折线
- **最近请求**：最近 8 条完成请求的时间、耗时、prompt（含缓存复用）、输出、tok/s、命中率、结束原因
- **选项**：面板右上角"选项"按钮（打开后显示"完成"）打开设置区，包含：
  - **语言**：跟随系统（默认）/ 中文 / English。"跟随系统"在宿主语言为英文时
    用英文，其余语言一律回退中文；手动选择按浏览器保存在 localStorage
  - **Strata 地址**：运行时覆盖代理目标（见"数据通路"）
  - **宽度设置**：状态条宽度（160–640px，默认 300）与展开面板宽度
    （320–960px，默认 560），失焦、回车或上下箭头时生效
  - **状态栏显示**：勾选状态条 meta 区要显示的内容——模型名称、解码速率、
    Prefill 速率、GPU 利用率、GPU 显存、GPU 温度、CPU、内存占用、排队数、请求数
    （默认开启解码速率、GPU 利用率、排队数；按浏览器保存在 localStorage）

## 数据通路

Strata 服务器不返回 CORS 头，浏览器无法直连。因此：

```
浏览器组件 --同源 fetch--> DSH Web 服务路由 /api/strata-panel/metrics
                              --Host 代理--> Strata GET /metrics
```

Host 半只读代理，带短缓存（默认 800 ms，按目标地址分键，多标签页共享）与超时（默认 5 s，
上限 60 s）；Strata 不可达时返回 502 JSON，面板显示红色离线状态。代理只转发文档化的
`requests` 查询参数与经过校验的 `baseUrl` 覆盖参数（仅接受 http/https 且 ≤500 字符，
其余返回 400；`allowBaseUrlOverride: false` 可整体关闭覆盖，返回 400），其余一律忽略。
上游响应体超过 8 MiB 时拒绝并返回 502 `response_too_large`（不缓存）。

展开面板"选项"里的"Strata 地址"输入框可在运行时覆盖代理目标（按浏览器保存在
localStorage，留空 = 使用服务器配置的默认地址）。注意：配置的 `apiKey` 只发给
配置的默认地址，覆盖地址不会携带该 key（覆盖目标若需要鉴权，请改用 patch 配置）。

## 配置

在 `cordis.patch.yml` 的 `strata-panel` 行：

| 键 | 默认 | 说明 |
|---|---|---|
| `baseUrl` | `http://127.0.0.1:8080` | Strata Terminal 服务器地址（文档默认监听；按实际部署修改） |
| `apiKey` | 空 | 服务器设了 api_key 时填写 |
| `timeoutMs` | `5000` | 单次上游请求超时 |
| `cacheMs` | `800` | 成功响应缓存时长，`0` 关闭缓存（上限 60000） |
| `allowBaseUrlOverride` | `true` | 是否允许面板运行时覆盖代理目标；收紧部署可设 `false` |

## 多语言维护

界面字符串的**来源**是 `locale/ui/zh.json` 与 `locale/ui/en.json`（各 91 键，
构建时校验键集一致、值非空；键数取数：`python3 -c "import json;print(len(json.load(open('locale/ui/zh.json'))))"`）。`client.js` 中 `// <ui-locales>` 标记块内的
`const zh` / `const en` 是**生成产物**，不要手改。修改界面字符串后运行：

```bash
npm run build:locale
```

（浏览器模块加载器无法 import 同目录文件，故字典以生成方式内嵌进 client.js。）
另有 `locale/en.json` / `locale/zh.json` 承载插件元信息（Plugin Manager 的
标题/描述/详情文档），与界面字符串分开维护。

## 测试

零依赖单元测试，使用 Node 内置 `node:test`：

```bash
npm test
```

- `test/host.test.js` — 代理路由行为：注册/卸载、JSON 透传、`requests` 白名单、
  `baseUrl` 覆盖与 400 校验、apiKey 只发默认地址、502/超时错误、缓存（命中/禁用/
  失败不缓存/按地址分键）、非法配置回退
- `test/client.test.js` — 用最小 React 替身加载 client.js：apply 接线（样式标签、
  字典、locale 同步、dock 注册与清理）、状态条首渲染、语言解析（跟随宿主/回退中文）、
  DetailPanel 各分支（数据渲染、派生指标、过期横幅、离线、加载态）、纯函数
  （格式化/状态标签/finish 映射/clamp）与设置持久化（含损坏存档回退）
- `test/locale.test.js` — 字典键集一致、值非空、client.js 内嵌字典与 JSON 源深度相等、
  元信息与清单（package.json/patch/client id）一致性
- `test/build-locale.test.js` — 生成器：校验规则、标记块渲染、幂等、fixture 端到端

`client.js` 工厂返回值中的 `__test` 键仅供测试使用，运行时忽略。

## 已知限制

规范登记处见 [docs/spec/known-limitations.md](spec/known-limitations.md)（KL-01~KL-10）。
摘要：只读边界（无控制操作）、轮询而非 SSE、有界 SSRF 面（`allowBaseUrlOverride` 可关）、
代理路由继承 DSH Web 监听地址（KL-10）、浮层 zIndex 待实测等。本节仅摘要，展开以分册为准。
