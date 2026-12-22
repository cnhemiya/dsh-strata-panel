# 行为契约（C）

> [← 返回 SPEC 索引](../../SPEC.md) · 编号在本文件表格首列定义，索引不复述。

| 编号 | 契约 | 验证方法 |
| :-- | :-- | :-- |
| C-01 | `/api/strata-panel/metrics` 是**只读代理**：只转发 Strata 的 `GET /metrics` 与白名单参数（`requests` = `all` 或 1–500 的整数；`baseUrl` = http/https 且 ≤500 字符，`allowBaseUrlOverride: false` 时拒绝覆盖返回 400），其余参数一律丢弃；**永不代理**控制类端点（`/load`、`/unload`、`/settings`、`/config`、`/v1/vram` 等） | `node --test test/host.test.js`（含白名单与 400 用例）；`grep -nE "load|unload|settings|vram" index.js` 无转发逻辑 |
| C-02 | 配置键与默认值：`baseUrl`（默认 `http://127.0.0.1:8080`，非法值告警并回退默认）、`apiKey`（空）、`timeoutMs`（5000，钳制上限 60000）、`cacheMs`（800，钳制上限 60000，`0` 关闭缓存）、`allowBaseUrlOverride`（true） | `node --test test/host.test.js`（含非法配置回退与钳制用例） |
| C-03 | `apiKey` **只发给配置的默认 baseUrl**；运行时 `baseUrl` 覆盖目标绝不携带该 key | `node --test test/host.test.js`（'sends the apiKey only to the configured default address'） |
| C-04 | locale 管线：`locale/zh.json` 与 `locale/en.json` 的 `ui` 键是界面字符串**来源**（client.js 内嵌块仅为生成产物）；`client.js` 中 `// <ui-locales>` 标记块禁止手改；改动后必须 `npm run build:locale`；构建校验两语言键集一致、值非空 | `npm run build:locale`（幂等）；`npm test`（locale.test.js 对账内嵌块与 JSON 深度相等） |
| C-05 | `client.js` 是浏览器模块：**无 import/JSX**，`require` 仅允许 `react` / `react-dom`（模块加载器不能引用同目录文件，新增文件无法被加载） | `grep -nE "^import |require\(" client.js | grep -vE "react"` 输出为空 |
| C-06 | 代理错误 JSON 形状 `{ error, message, baseUrl? }`，错误码：`strata_unreachable`（502）、`invalid_baseUrl`（400）、`response_too_large`（502）、`override_disabled`（400）；客户端按错误码给出本地化提示 | `node --test test/host.test.js test/client.test.js`（错误分类用例） |
| C-07 | 上游响应体超过 8 MiB 时拒绝：返回 502 `response_too_large`，**不写入缓存** | `node --test test/host.test.js`（'oversized upstream bodies answer 502 without caching'） |
