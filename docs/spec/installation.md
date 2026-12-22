# 安装规约（IN）

> [← 返回 SPEC 索引](../../SPEC.md) · 编号在本文件定义。安装/更新/生效/验证的判据条款。

| 编号 | 判据条款 | 事故来源 | 验证方法 |
| :-- | :-- | :-- | :-- |
| IN-01 | CLI 安装命令形态：`dsh plugin --profile <profile 名> add <本地目录 \| github:<owner>/<repo> \| tarball>`；README 示例用 `web`（本机实际存在的 profile），profile 名可更换 | 官方发布教程（DSH 文档 docs/user/develop/basic/publish.zh.md）核实：`dsh plugin --profile demo add ./hello-plugin`、`github:you/hello-plugin`；示例 profile 若不存在会新建空 profile，起不了 GUI | `dsh plugin --profile web add github:cnhemiya/dsh-strata-panel`（干跑前先确认 profile 存在：`ls ~/.dsh/profiles/`） |
| IN-02 | GUI / 编程等价入口：DSH 插件管理"添加插件"（本地目录），或 `plugin_manager` 的 `install_bundle`（target = 绝对目录）；安装后默认启用 | 目录链接安装免去发布流程；本仓库当前开发方式 | 安装结果看 `application: applied` 与 `warnings`；`list_bundles` 见 `@local/dsh-strata-panel` 行 |
| IN-03 | 生效规则：插件代码或 `cordis.patch.yml` 改动需**重启 DSH**（Host 模块换代）；仅 Client 改动刷新页面即可 | 实测：运行中 DSH 长期跑旧 Host 模块，重启前 baseUrl 覆盖参数被忽略 | 新旧 Host 模块探针须在**已鉴权上下文**执行（浏览器控制台 `fetch('/api/strata-panel/metrics?baseUrl=ftp://x')` 看 status）：400 = 新模块（校验 baseUrl），200／502 = 旧模块（忽略覆盖参数，见 OPEN-01）；裸 `curl` 会先被鉴权层以 401 `unauthorized` 拦截，无法判别换代 |
| IN-04 | 安装后验证两步：路由探针（IN-03 命令返回 200 且 body 为 Strata metrics JSON）+ 槽位注册检查（Client `Slots.listSubTree` 的 `conversation.composer.dock` occupants 含 `strata-panel` 且 active；**需已打开并连接的 Web 页面**，无活跃页面时查询会超时） | 仅"安装成功"不代表面板可见；渲染已验证（TBD-01 于 2026-12-10 收口） | `curl -s http://127.0.0.1:3080/api/strata-panel/metrics \| head -c 200`；inspect `Slots.listSubTree` root=`conversation.composer.dock` |

## 与其他分册的分工

- 用户操作视角的安装/使用步骤 → [README](../../README.md) 与 [docs/manual/manual.md](../manual/manual.md)
- 代理与配置契约 → [behavior-contracts](behavior-contracts.md)
- 部署收口档案 → [已解决台账](issue-ledger-resolved.md) OPEN-01
