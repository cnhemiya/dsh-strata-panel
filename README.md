# Strata 监控面板（dsh-strata-panel）

语言：[中文](README.md) | [English](README.en.md) · [GitHub](https://github.com/cnhemiya/dsh-strata-panel)

[![版本](https://img.shields.io/badge/版本-1.2.5-blue)](docs/changelog/changelog-v1.2.5.md) [![License: MulanPSL-2](https://img.shields.io/badge/License-MulanPSL--2-blue)](LICENSE) [![DSH](https://img.shields.io/badge/DSH-%E2%89%A50.3.0--rc.4-green)](https://github.com/deepseek-ai/deepseek-harness)

DSH（DeepSeek Harness）Web 插件：在输入框下方提供 **Strata Monitor 监控面板**——状态条常驻、
点击向上展开详情面板，实时查看 Strata 推理服务器的模型、请求、解码速度、GPU 与累计统计。
纯 JS ESM、零运行时依赖；只读监控，不发送任何控制指令。

![Strata 状态条](assets/images/status-bar.png)

![Strata 详情面板](assets/images/panel.png)

## 功能

- **状态条**：状态灯（黄=运行 / 绿=空闲 / 红=离线 / 灰=加载中或未加载）、状态文本、可配置 meta
  （模型名 / 解码速率 / 预填充速率 / GPU 利用率 / GPU 显存 / GPU 温度 / CPU / 内存 / 排队数 / 请求数）
- **详情面板**：引擎、当前请求（含上下文占用）、累计统计、硬件、tok/s 与 GPU 趋势、最近 8 条请求；
  向上浮层展开，输入框不动；Esc / 外部点击收起
- **选项**：界面语言（跟随系统 / 中文 / English）、Strata 地址覆盖、状态条与面板宽度、
  状态栏显示项；按浏览器持久化
- **只读代理**：Strata 不发 CORS 头，由 Host 半经 DSH Web 同源路由代理 `GET /metrics`；
  参数白名单、apiKey 守卫、8 MiB 响应上限

## 安装

前置：已安装 DSH（Web 界面），且 DSH 主机可访问 Strata Monitor 服务器。

### 插件管理安装（本地目录）

1. 在 DSH 插件管理中添加本目录（本地目录安装，`plugin_manager` 的 `install_bundle`）
2. 安装后默认启用，状态条出现在输入框下方

### 源码安装

```bash
# 取源码并安装进指定 profile（目录链接安装）
git clone https://github.com/cnhemiya/dsh-strata-panel.git dsh-strata-panel
dsh plugin --profile web add ./dsh-strata-panel

# 或直接从 GitHub 仓库安装（无需 clone）：
dsh plugin --profile web add github:cnhemiya/dsh-strata-panel
```

> 注：profile 名可更换——示例用 `web`（最常用的 profile）；安装进其他 profile 时换成对应名字。
> 本仓库为开源项目（MulanPSL-2），仓库地址与 clone 命令可公开引用。

**生效规则**：插件代码或 `cordis.patch.yml` 改动需**重启 DSH**；仅界面改动刷新页面即可。

## 使用

界面操作、选项设置与故障排查见使用手册：[中文](docs/manual/manual.md) · [English](docs/manual/manual.en.md)。

## 配置

`cordis.patch.yml` 的 `strata-panel` 行（修改后重启）：

| 键 | 默认 | 说明 |
| :-- | :-- | :-- |
| `baseUrl` | `http://127.0.0.1:8080` | Strata 服务器地址，按实际部署修改 |
| `apiKey` | 空 | Strata 设了 api_key 时填写 |
| `timeoutMs` | `5000` | 单次请求超时（上限 60000） |
| `cacheMs` | `800` | 成功响应缓存（`0` 关闭，上限 60000） |
| `allowBaseUrlOverride` | `true` | 是否允许面板内覆盖地址 |

## 开发

| 操作 | 命令 |
|---|---|
| 测试 | `npm test`（node:test，64 例） |
| 界面字符串生成 | `npm run build:locale`（改 `locale/{zh,en}.json` 的 `ui` 键后必须跑） |
| 文档自检 | `npm run doc:guard` |
| 语法检查 | `node --check client.js && node --check index.js` |

目录：`index.js`（Host 代理）· `client.js`（Client 界面，内嵌界面字符串块为生成产物）·
`locale/`（`meta` 插件元信息 + `ui` 界面字符串来源）· `test/` · `docs/spec/`（规范）· `scripts/`。

## 文档

- [SPEC.md](SPEC.md) — 规范索引（契约 / 变更 / 已知限制 / 台账）
- [AGENTS.md](AGENTS.md) — AI 会话入口
- [docs/DETAIL.md](docs/DETAIL.md) — 产品与技术文档
- [docs/manual/manual.md](docs/manual/manual.md) — 使用手册（中 / [英](docs/manual/manual.en.md)）
- [docs/changelog/](docs/changelog/) — 发版记录
- [docs/references/strata-api.md](docs/references/strata-api.md) — Strata 服务器 API 参考

## 许可证

[MulanPSL-2](LICENSE)（木兰宽松许可证第2版）
