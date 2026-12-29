# SPEC 索引

> 本仓库规范体系索引。AI 会话入口见 [AGENTS.md](AGENTS.md)；产品与使用文档见 [docs/DETAIL.md](docs/DETAIL.md)。

## 编号 → 文件

| 编号前缀 | 定义文件 | 说明 |
| :-- | :-- | :-- |
| C | [docs/spec/behavior-contracts.md](docs/spec/behavior-contracts.md) | 对外契约（不可破坏的基线） |
| AC | [docs/spec/behavior-changes.md](docs/spec/behavior-changes.md) | 已接受的对外行为变更（含破坏点） |
| KL | [docs/spec/known-limitations.md](docs/spec/known-limitations.md) | 有意接受、不修的已知限制 |
| OPEN / TBD | [docs/spec/issue-ledger-unresolved.md](docs/spec/issue-ledger-unresolved.md) | 未解决项 / 待取证项 |
| FND | [docs/spec/issue-ledger-resolved.md](docs/spec/issue-ledger-resolved.md) | 已收口条目（编号保留不复用） |
| CS | [docs/spec/code-standards.md](docs/spec/code-standards.md) | 代码与测试规范判据 |
| PR | [docs/spec/privacy-rules.md](docs/spec/privacy-rules.md) | 隐私与机器特定信息判据 |
| IN | [docs/spec/installation.md](docs/spec/installation.md) | 安装/生效/验证判据 |

取号规则：取该前缀下一个未用编号；已关闭编号永不复用；每个编号只在定义文件出现一次（表格首列或标题），索引只做映射、不复述内容。

## 分册地图

| 分册 | 何时读 |
| :-- | :-- |
| behavior-contracts.md | 改路由 / 配置 / 错误形状 / locale 管线之前，先读对应契约 |
| behavior-changes.md | 追查"行为为何变了"、评估升级或部署影响时 |
| known-limitations.md | 遇到疑似缺陷时，先查是否属有意不修 |
| issue-ledger-unresolved.md | 接手未解决工作、为真实环境项取证时 |
| issue-ledger-resolved.md | 查历史决策、取证与收口依据时 |
| changelog-rules.md | 发版、写或更新 changelog 时 |
| documentation-rules.md | 新增/修改文档（手册、DETAIL、截图、导航）时 |
| code-standards.md | 改代码、加测试、动模块约束/副作用纪律时 |
| privacy-rules.md | 写示例、记录变化、新增截图时 |
| installation.md | 安装/更新/重装插件、判断生效与验证时 |

## 当前基线

- 版本：`1.2.8`（取数：`python3 -c "import json;print(json.load(open('package.json'))['version'])"`）
- 许可证：MulanPSL-2（见 [LICENSE](LICENSE) 与 package.json `license` 字段）
- Changelog：[docs/changelog/](docs/changelog/) 目录级登记；现有 `docs/changelog/changelog-v1.0.0.md`、`docs/changelog/changelog-v1.1.0.md`、`docs/changelog/changelog-v1.2.0.md`、`docs/changelog/changelog-v1.2.1.md`、`docs/changelog/changelog-v1.2.2.md`、`docs/changelog/changelog-v1.2.3.md`、`docs/changelog/changelog-v1.2.4.md`、`docs/changelog/changelog-v1.2.5.md`、`docs/changelog/changelog-v1.2.6.md`、`docs/changelog/changelog-v1.2.7.md`、`docs/changelog/changelog-v1.2.8.md`；
  规约见 [docs/spec/changelog-rules.md](docs/spec/changelog-rules.md)
- git：附注 tag `v1.0.0` 至 `v1.2.8` 已推送 origin 与 gitee 镜像（取数：`git ls-remote --tags origin`、`git ls-remote --tags gitee`）
- 测试：64 例（取数：`npm test`；静态计数：`grep -o "test('" test/*.test.js | wc -l`）
- 文档自检：`npm run doc:guard` 全 0

## 维护规约

1. AI 负责新增条目、更新状态、编号与数字对账；人类只做裁决与验收。
2. 改动对外行为前，**先登记 AC，再改代码**。
3. 关闭条目标 `✅ 已修` + 日期 + 依据（commit 或验证命令），条目保留不复用编号。
4. 状态词表：待取证（TBD）／修复中（OPEN）／✅ 已修／已接受（AC）／有意不修（KL）／收口。
5. 手写数字必须旁附取数命令；文档一致性由 [scripts/doc_guard.js](scripts/doc_guard.js) 门禁（死链 / 文字死链 / 悬空编号 / 重复定义 / 数字漂移 / 版本一致）。
