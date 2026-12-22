# 代码规范（CS）

> [← 返回 SPEC 索引](../../SPEC.md) · 编号在本文件定义。条款写成**判据式**（怎样算合规），
> 附事故来源与可粘贴的验证命令；不写手段式禁令。

| 编号 | 判据条款 | 事故来源 | 验证方法 |
| :-- | :-- | :-- | :-- |
| CS-01 | `client.js` 必须保持可被浏览器模块加载器装载：无 `import`/JSX/TS，`require` 仅限 `react` 与 `react-dom`；新增 UI 能力必须能在该约束内实现 | 平台约束：加载器不能引用同目录文件；官方模板同样只用这两个依赖 | `grep -n "^import " client.js` 输出为空；`grep -n "require(" client.js` 仅 react / react-dom 两行 |
| CS-02 | `client.js` 的 `// <ui-locales>` 块是生成产物：界面字符串只改 `locale/{zh,en}.json` 的 `ui` 键再 `npm run build:locale`，禁止手改块内内容 | 手改会在下次构建被覆盖，且与 JSON 源漂移（C-04 管线） | `node scripts/build-locale.js` 连跑两次 `cmp` 一致；`npm test`（locale.test.js 对账内嵌块与 JSON 深度相等） |
| CS-03 | 零运行时依赖：`package.json` 不得出现 `dependencies` 字段；Host 半只用 Node 全局与注入服务 | 目录链接安装要求自包含；多一个依赖就多一个供应链面 | `python3 -c "import json;assert 'dependencies' not in json.load(open('package.json'))"` 退出码 0 |
| CS-04 | 每个 effect（组件或 `ctx`）必须返回清理函数，撤销该作用域注册的全部资源（定时器 / 监听器 / 观察器 / 槽位注册） | 泄漏 = 卸载后残留轮询与监听；cordis 契约：注册归属上下文 effect | `npm test`（'polling lifecycle' 用例：cleanup 后在途请求 aborted、无后续轮询） |
| CS-05 | `setState` updater 必须纯：只计算并返回新值；持久化等副作用写在 updater 之外 | StrictMode / 并发渲染下 updater 可能执行两次，内嵌副作用重复写 | `grep -n "saveWidths(\|saveBarItems(\|saveLang(" client.js` 逐命中确认不在 `set…((prev) =>` 体内 |
| CS-06 | 每条失败路径必须与成功路径**可区分**：分类本地化消息（401 / 地址非法 / 响应过大 / 超时 / 不可达），不抛原始状态串；过期数据不得冒充现行（断线挂横幅） | 首轮评审 P0：无差别错误与过期数据破坏监控面板可信度 | `npm test`（error classification 与 stale banner 用例） |
| CS-07 | 行为变更必须带锁住它的测试（同一提交）；断言针对可观察行为与派生值（如上下文占用 47.7%），不是"渲染不抛错" | 无测试的中间提交使 bisect 无意义；"不抛错"断言捕获不了回归 | `npm test` 全绿；抽查新用例断言的具体性 |
| CS-08 | 测试替身默认不得启用副作用路径：React 替身的 effect 仅在测试传入收集器时执行；`fetch` 必须显式 stub | 真实踩坑：首渲染测试触发真实轮询链（定时器 + 真实 fetch），整套件挂起 | 套件应在秒级结束（取数：`npm test` 的 duration_ms）；变慢先查此条 |
| CS-09 | 给代理新增转发目标或参数属于契约变更：先登记 AC，再改代码，再补 host 测试 | C-01 只读边界不得被"顺手加一个"侵蚀 | `npm test`（host 白名单与 400 用例）；[behavior-changes](behavior-changes.md) 有对应 AC |
| CS-10 | 不写凑数的镜像测试（把常量抄一遍）；主动不测的部分把理由写进测试注释或已解决台账 | 覆盖率数字不是目标；镜像测试让下一个人误以为那里被守住 | 测试注释与已解决台账记录未测/已收口部分（视觉渲染、z-index 堆叠等） |
| CS-11 | 状态条（`.spDock` / `.spBar`）必须沿用宿主状态栏插件药丸皮肤，与 StatsPills / ContextMeter 同形：透明底、无边框、无阴影、`--dsw-radius-sm` 圆角、`1px 8px` 内边距、`--dsh-content-font-size-secondary` 字号与 `calc(20px + --dsh-content-font-delta-secondary)` 行高、`--dsw-alias-label-tertiary` 常态色、悬停与 `aria-expanded="true"` 取 `--dsw-alias-interactive-bg-hover` + `--dsw-alias-label-secondary`；语义色只用于状态灯与错误/过期文本；状态条不得使用 `bg-layer-*`、`border-l1`、`elevation-*` 造卡片感（详情面板浮层不受此限） | 宿主状态栏插件均为药丸形态，卡片形态破坏状态栏视觉一致性（2026-12-13 改，登记见 AC-06） | `grep -n "'.spBar{" client.js` 命中行含 `border:none` 与 `background:transparent`，且不含 `border:1px`、`box-shadow`、`bg-layer` |

## 与其他分册的分工

- 对外承诺与破坏点 → [behavior-contracts](behavior-contracts.md) / [behavior-changes](behavior-changes.md)
- 有意不修的边界 → [known-limitations](known-limitations.md)
- 未解决与待取证 → [未解决台账](issue-ledger-unresolved.md)；已收口档案 → [已解决台账](issue-ledger-resolved.md)
- 文档与数字纪律 → [documentation-rules](documentation-rules.md)（本分册只管代码与测试）
