# 文档体系规则

> [← 返回 SPEC 索引](../../SPEC.md) · 新增或修改任何文档（手册 / DETAIL / 截图 / 导航）时读本篇。
> Changelog 专属规则见 [changelog-rules.md](changelog-rules.md)。

## 文档角色（一类一文档，不互相复述）

| 文档 | 角色 | 读者 |
| :-- | :-- | :-- |
| [SPEC.md](../../SPEC.md) | 规范索引：编号映射、基线、维护规约 | 维护者 / AI |
| docs/spec/ 分册 | 契约 / 变更 / 限制 / 台账 / 规约 | 维护者 / AI |
| [AGENTS.md](../../AGENTS.md) | AI 会话入口：地图 + Never + 防错 | AI |
| [README.md](../../README.md) · [README.en.md](../../README.en.md) | 仓库门面：概述 / 安装 / 快速导航 | 用户 / 维护者 |
| [docs/DETAIL.md](../DETAIL.md) | 产品与技术文档：功能、数据通路、配置、测试 | 维护者 / 高级用户 |
| [docs/manual/manual.md](../manual/manual.md) · [manual.en.md](../manual/manual.en.md) | 使用手册：面向最终用户 | 用户 |
| docs/changelog/ | 发版记录（规约见 changelog-rules） | 用户 / 维护者 |
| docs/references/ | 外部项目参考（Strata API 等），豁免本地死链检查 | 维护者 |
| assets/images/ | 截图，供 DETAIL / 手册引用 | 用户 |

**复述即漂移**：同一事实只在一处展开；他处只放链接或编号（编号规则见 SPEC.md"取号规则"）。手册与 DETAIL 的分工：
手册写"怎么用"（界面操作、故障排查），DETAIL 写"怎么工作"（架构、契约、管线）。

## 双语同步规则

- 手册中/英两份**结构对称**：小节、表格行、FAQ 一一对应；改一份必须同改另一份
- 对称性自查：两文件的小节标题数量与顺序一致（取数：`grep -c "^## " docs/manual/manual.md docs/manual/manual.en.md` 应相等）
- README 语言行**枚举全部语种且顺序固定**（中文、English、……新增语种追加在后），
  全部写成指向对应 README 的链接，**位置不随当前文件更换**；
  新增语种时同步更新所有 README 的语言行与手册
- changelog 的双语规则见 changelog-rules（上中下英）；DETAIL 与分册暂只维护中文

## 新增文档登记规则

- 新增**顶层文档或目录**必须登记：规范类进 SPEC.md 分册地图；用户类进 `docs/manual/`；
  发版类进 `docs/changelog/`；并在 AGENTS.md 文档导航加一行
- 登记行给出"何时读"或"读者"，不写内容摘要

## 截图规则

- 截图存 `assets/images/`，以相对路径被 DETAIL / 手册引用（doc:guard 校验链接存在）
- 截图清单（仓库根 `screenshots.json`）为相对路径数组，枚举 `assets/images/` 下全部截图；
  **维护者为用户本人，AI 代管期间不得修改**，无门禁对账——增删截图时提醒用户更新
- **界面可见行为变化**（状态条元素、面板分区、选项、界面字符串）后检查截图是否过期；
  过期截图在未解决台账挂 OPEN，更新后收口并移入已解决台账
- 截图只存亮色主题即可（暗色走查已于 2026-12-10 随 TBD-01 收口验证）

## 行为变更的文档同步顺序

1. 登记 `AC-xx`（先于改代码，SPEC 维护规约第 2 条）
2. 改代码 + 测试
3. 同步 `docs/DETAIL.md`；面向用户的可见变化同步**手册中英两份**
4. 已知限制变化同步 `docs/spec/known-limitations.md`；未解决项进 `docs/spec/issue-ledger-unresolved.md`（收口后移入已解决台账）
5. 发版时写 changelog（changelog-rules）

## 术语标准

- UI 字符串统一称"**界面字符串**"，其来源文件称"**界面字符串来源**"
  （`locale/{zh,en}.json` 的 `ui` 键）；不使用"文案""文案唯一来源"等变体
- 英文对应 "UI strings" / "source of UI strings"；插件元信息（Plugin Manager 标题/描述）
  称 "plugin metadata"，与界面字符串分开表述
- 新文档与改稿时遵守本条；存量文档由维护者统一替换（2026-12-10 已全仓替换一次）

## 隐私与机器特定信息

规则本体见 [privacy-rules](privacy-rules.md)（PR-01~PR-04）：不写机器特定信息、示例用通用值、
截图入库前过目、判定以"能否定位到个人或私有拓扑"为准。本分册不复述。

## 门禁

- `npm run doc:guard` 覆盖：markdown 死链与锚点存在性、反引号文字死链（含图片扩展名）、
  悬空/重复编号（C/AC/KL/OPEN/TBD/FND/CS/PR/IN）、"N 例"与"各 N 键"数字对账、"N 分册"计数、
  版本一致（`版本：`/`Version:`/`版本 v` 与 changelog 文件名/标题）、README/手册双语节数对称、
  changelog 中英两半 `###` 小节对称、README 语言行顺序（中文先于 English）、
  台账（未解决/已解决）状态列词表；新增文档自动纳入扫描（全仓 `.md`）
- 门禁盲区（暂不覆盖）：KL/OPEN "已修未收口"启发式扫描、文档内嵌取数命令实跑
- 有意取舍：`package.json` `files` 不含 `scripts/`（开发脚本不入库安装包）；`docs/` 入库，
  其中对 `scripts/*` 的反引号引用在安装包内为死链——文档面向仓库，不视为缺陷
  （doc:guard 仅在仓库内运行，故不报）
- 手册与 DETAIL 不写无取数命令的绝对数字；引用编号不复述条目内容
