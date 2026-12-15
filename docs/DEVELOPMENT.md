# 开发文档 · DSH 插件套件（dsh-plugin-balance-usage monorepo）

| 项 | 值 |
|---|---|
| 仓库目录 | `dsh-plugin-balance-usage`（目录名保留） |
| 包 | `dsh-plugin-balance-usage` / `dsh-plugin-sidebar-toolkit` / `dsh-plugin-suite` |
| 版本 | `1.0.0`（三个包同版本） |
| 类型 | DeepSeek Harness（DSH）Cordis 插件 / Bundle |
| 目标运行时 | DSH `^0.3.0-rc.1`（仅 0.3.x 线；当前验证环境：Windows 上的 `0.3.0-rc.1`） |
| 形态 | balance：Host 半 + Client 半；toolkit：Host 半 + Client 半；suite：元 bundle（无运行时代码） |
| 代码量 | 随发布变化，不在文档里写死行数；以仓库为准，`node tools/verify.mjs` 检查语法/JSON/契约 |
| 运行时依赖 | 无第三方运行时依赖（Node 内置 + DSH 宿主服务） |
| 分发 | 仅 GitHub（不发布 npm）；套件从 `github:<owner>/<repo>#v<tag>` 安装；手动更新 |
| 许可 | MIT |
| 最后更新 | 2026-12-15（1.0.0） |

配套文档：[状态快照](STATUS.md) · [路线图](ROADMAP.md) · [维护手册](MAINTAINING.md) · [对账校准设计](CALIBRATION.md) · [个人数据与迁移](MIGRATION.md) · [变更记录](CHANGELOG.md)

---

## 0. 1.0.0 架构变化（先读）

0.x 时只有一个包 `dsh-plugin-balance-usage`（`index.js` + `client.js` 都在仓库根目录），面板和侧栏工具条（截图、重启）混在同一个包里。1.0.0 把它拆成三个包：

| 包 | 目录 | 角色 | Host 通道 | Client locale 命名空间 | 数据文件 | Windows 专属 |
|---|---|---|---|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | 额度与消耗面板（悬停卡、完整页、逐轮用量行、校准） | `/dsh-plugin-balance-usage` | `balance.usage` | `$DSH_HOME/plugin-data/balance-usage/{settings.json, calibration.json, balance-history.json}` | 无 |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | 侧栏工具条 + 工具注册表 + 截图 + 重启 | `/dsh-plugin-sidebar-toolkit` | `sidebar.toolkit` | 同目录下 `restart-marker.json`、`restart-helper.ps1`、`restart-helper.log`；包内 `native-capture.ps1` | 原生截图、重启 |
| `dsh-plugin-suite` | `packages/suite` | 元 bundle：`index.js` = `export {};`，`cordis.patch.yml` 插入两个包的行 | 无 | 无 | 无自己的数据 | 继承两个包 |

- **Loader 行 id**：独立 balance 为 `dsh-plugin-balance-usage:usage`；独立 toolkit 为 `dsh-plugin-sidebar-toolkit`；套件插入 `dsh-plugin-suite:sidebar-toolkit` 与 `dsh-plugin-suite:balance-usage`。**套件和两个独立包不能同时启用**（同一插件两套行，重复）。
- **套件依赖**：`packages/suite/package.json` 用 `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage`（及 `.../packages/sidebar-toolkit`）。仓库坐标已在首次发布时由 `node tools/configure-github.mjs GLSYCOSMIC/dsh-plugin-suite` 配置；**分发只有 GitHub；更新手动装新 tag。**
- **数据路径不变**：所有插件数据仍归在 `$DSH_HOME/plugin-data/balance-usage/`。重启 marker/helper/log 虽然现在归工具条包所有，也仍然留在该目录（保持升级兼容）。
- **工具条 localStorage 键改名**：`balance-usage:toolbar:*` → `sidebar-toolkit:toolbar:*`；旧偏好不读取，升级后工具条重置为展开/显示一次。
- **根目录旧文件已删除**：0.x 的 `index.js` / `client.js` / `cordis.patch.yml` / `locale/` / `native-capture.ps1` 在 1.0.0 已从仓库根移除；**source of truth 是 `packages/*`**。新读者只按本表与仓库结构理解。
- **不包含**：技能（`screenplay` / `code-plan-review` / `long-term-memory`）、7 个官方插件（`terminal` / `session-search` / `timeline` / `inspector` / `voice-input` / `session-auto-resume` / `feishu`）、运维脚本（`disk-check` / `dsh-data-migrate`）都不在本仓库或套件中。

维护操作（加工具、发版、回滚、排障）见 [MAINTAINING.md](MAINTAINING.md)；当前实际进度与未完成项见 [STATUS.md](STATUS.md)。

---

## 1. 项目概览

### 1.1 要解决的问题

DSH 在一次会话中会持续消耗 token，但界面只有单会话的 Statistics 明细和一个跳转平台账单页的链接。缺少跨会话的汇总视角：今天花了多少、趋势如何、缓存命中如何、这一轮花了多少、子代理算不算进来、余额还剩多少、还能撑几天、估算准不准。另外，侧栏需要一组随手可用的小工具（截图、重启），并且以后要能持续往里加。

### 1.2 交付形态

| 交互 | 内容 |
|---|---|
| 悬停侧栏入口（balance） | 今日柱状图、今日合计、估算花费、缓存命中率 |
| 点击侧栏入口（balance） | 完整页：平台余额卡、本机消耗表、缓存环形图、14 天折线、按模型与会话拆分、校对、导出 |
| 平台余额卡（balance） | 余额、赠送/充值拆分、**7 天消耗柱 + 余额折线**、**还能用几天**、**今日消耗占余额**、**按模型占比**、**告警阈值**、校对 |
| 每条回复结束（balance） | `本轮 169.9k tok · ¥2.31（含子代理 143.2k）`，悬停分两栏 |
| 侧栏工具条（toolkit） | 截图（原生多屏框选，复制/保存 PNG）、重启 DSH（确认后重启，下次加载提示「已重启成功」）、折叠/隐藏/恢复圆点、工具注册表 |

### 1.3 需求演进

| 轮次 | 原始诉求 | 方案变化 |
|---|---|---|
| R1 | 悬停头像看当日消耗 | 初版：余额按手动录入推算 |
| R2 | 要求**真实余额** | `GET /user/balance` + 已保存 API key |
| R3 | 命中率、折线、每轮花费 | Host 加 `daily` 与 `turns`；Client 加 `turnTail` |
| R4 | **校对按钮** | 两次读数对账，整体系数 |
| R5 | 子代理消耗没算进单轮 | `turns` 递归后代，时间窗归属 |
| R6 | 修完仍只显示自身（**映射 BUG**） | 双主键 + 轮序回退 + 失败显式标记 |
| R7 | 数字溢出、纵向表格、扇形图、环比、导出 | 表格重排 + 环形图 + `yesterday` + CSV/复制 |
| R8 | 余额卡太空、要曲线与占比、删今日列横线 | 余额历史 + 四块内容；环比无数据不再占位 |
| R9（1.0.0） | 工具条要能持续加工具、包职责分离、便于长期维护 | 拆成 balance / sidebar-toolkit / suite 三个包；工具条加工具注册表；文档体系（AGENTS/STATUS/ROADMAP/MAINTAINING/MIGRATION/HANDOFF）；GitHub-only + 手动更新 |

---

## 2. 系统架构

### 2.1 三个包

```
┌──────────────────────── Client（浏览器 / 渲染进程）─────────────────────────┐
│ balance-usage client                                                        │
│   sidebar.panellist ──► 入口 + 悬停卡                                        │
│   main              ──► 完整页（余额卡/消耗表/环形图/折线/校对/导出）         │
│   conversation.chat.turnTail ──► 每轮结束行                                  │
│            │ owner-only RPC  /dsh-plugin-balance-usage                      │
│            │ summary | balance | turns | calibrate | reset-calibration      │
│            │ set-settings                                                   │
│ sidebar-toolkit client                                                      │
│   sidebar.footer.action ──► 工具条（折叠/隐藏/恢复圆点）+ 工具注册表          │
│            │ owner-only RPC  /dsh-plugin-sidebar-toolkit                    │
│            │ capture-start | capture-status | capture-screen                │
│            │ crop-to-clipboard | screenshot-dispose                         │
│            │ restart-app | restart-status                                   │
└──────────────────────────────────┬──────────────────────────────────────────┘
                                   │
┌──────────────────────────────────▼──────────────────────────────────────────┐
│ balance-usage Host                                                          │
│   ctx.sessionQuery ──► 全部会话日志 ──► 后代归属 ──► 折叠 ──► 计价          │
│   ctx.deepseekAuth ──► GET /user/balance ──► 余额 + 每日快照                │
│   $DSH_HOME/plugin-data/balance-usage/{calibration,balance-history,settings}.json │
│ sidebar-toolkit Host                                                        │
│   native-capture.ps1 / PowerShell ──► 截图会话、应用内回退、剪贴板           │
│   PowerShell + WMI Win32_Process.Create ──► restart-helper.ps1             │
│   $DSH_HOME/plugin-data/balance-usage/restart-{marker.json,helper.ps1,helper.log} │
│ suite：无运行时代码；cordis.patch.yml 插入以上两个包的 Loader 行             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**设计原则**：所有口径与金额计算都在 balance 的 Host，Client 只负责呈现与格式化，所以几处数字必然同源。工具条工具如果需要宿主信息，也走 toolkit 的 owner-only RPC，而不是在前端重复实现。

### 2.2 为什么不把计价放前端

计价依赖单价、分时、别名映射、token 四分量、校准系数、子代理归属规则。前端复制一份必然漂移。唯一例外是缓存命中率——纯比值，不涉及金额。

### 2.3 包机制

- 每个包都是 Cordis bundle：`dsh.bundle.patch` 指向 `cordis.patch.yml`；Host 入口 `index.js`，Client 入口 `client.js`（由 `dsh.client` 声明平台与注入依赖），`locale/*.json` 提供 meta，`icon.svg` 提供图标。
- `packages/suite` 没有 Client 入口；它的 `cordis.patch.yml` 只插入两行，`dependencies` 指向两个包。安装套件时依赖解析由 DSH / 包管理器完成。
- 三个包同版本发布；套件依赖固定到 `#v<version>`，与本次 tag 对齐。

---

## 3. 数据来源与口径

### 3.1 本地消耗

| 项 | 说明 |
|---|---|
| 数据源 | DSH 的会话日志（`ctx.sessionQuery` 读取；默认 `$DSH_HOME/sessions`，以 DSH 数据目录配置为准） |
| 统计对象 | 已提交 `assistant/message` 的 `usage` |
| 分量 | `inputTokens`（未命中）、`outputTokens`、`cacheReadTokens`、`cacheWriteTokens` |
| 去重 | 分叉会话的继承前缀跳过 |
| 缓存 | 落盘日志不可变，解析结果缓存；运行中的会话 20s 重读 |
| 并发 | 日志并行读取上限 3 |
| 时区 | 按客户端 `offsetMinutes` 划分周期 |

### 3.2 缓存命中率

```
hitRate = cacheRead / (input + cacheRead)
```

`inputTokens` 是未命中部分；分母为 0 显示 `—`；`cacheWrite` 不计入分母。环形图的另一口径把未命中定义为 `input + cacheWrite`（见 §5.4）。

### 3.3 计价模型

| 模型 | 输入未命中 | 缓存命中 | 输出 |
|---|---|---|---|
| `deepseek-flash` | 2 | 0.04 | 8 |
| `deepseek-v4-pro` | 9 | 0.3 | 27 |

（人民币 / 百万 token，高峰价）

- 分时：北京时间工作日 `09:00–12:00`、`14:00–18:00` 全价，其余（含周末）乘 `0.5`，固定 `UTC+8`
- 缓存写入按输入未命中价；别名归一（含旧 `deepseek-v4-flash` 名称）；无价模型只计 token
- 节假日未建模，由校准吸收

唯一计价函数 `eventCost(usage, model, epochMs)`，在 `packages/balance-usage/index.js`。

### 3.4 平台余额

`GET https://api.deepseek.com/user/balance`，经 `ctx.deepseekAuth` 取 key（不落盘、不写日志），严格校验 `balance_infos[]`，缓存 20s，超时 15s。

### 3.5 校准（概述）

```
k = (基准余额 - 本次余额) / (本次累计估算 - 基准累计估算)
```

见 [CALIBRATION.md](CALIBRATION.md)。

### 3.6 子代理消耗归属

子代理跑在独立会话，header 带 `parentSession` / `origin: subagent` / `delegationDepth`。

**时间窗**：父轮窗口 = 该轮 `turn/start` → 下一轮 `turn/start`；最后一轮到自己的 `turn/end`，未关闭则开放。后代 `assistant/message` 按事件时间落窗；窗口外归最近轮并标 `overflow`。

**来源轮**：子会话首个 `turn/start` 所在的父轮，标 `spawned: true` 并画 `⟳`；后续轮把该子会话用量累进 `delegatedFrom: [{ turn, tokens, costCny }]`。

**行号对齐**：主键 `turn-tail.turn`（日志基准），未命中按 `timeline.turnOrder` 序号回退；RPC 失败或有后代却匹配不到时行尾 `*`，悬停写明「子代理数据暂不可用」。

**输出**：`tokens / costCny`（两侧之和）+ `tokensSelf` / `tokensDelegated` + `self` / `delegated` + `delegatedFrom` + `spawned` + 可选 `overflow`。

### 3.7 昨日同期

环比不用“昨日整日”：`from = 今日零点 − 1 天`，`to = now − 1 天`，即昨日 00:00 到昨日同一时刻。昨日为 0 或缺失 → **整行不渲染**（不显示 `—`，也不占高度）。

### 3.8 余额历史与设置

| 文件 | 内容 |
|---|---|
| `$DSH_HOME/plugin-data/balance-usage/balance-history.json` | `{ version, entries: [{ date, currency, balance, at }] }`，每个本地日期一条 CNY 记录，同日覆盖，保留 30 天，损坏当空 |
| `.../settings.json` | `{ version, thresholdCny }`，默认 50，原子写入 |

写入时机：`balance` RPC 成功（或 20s 缓存命中）时写当天快照；首次加载由 `balance` 触发，不用过期缓存伪造当天余额。`summary` 也返回 `settings` 与 `balanceHistory`，并在有新鲜余额缓存时刷新当天快照。

### 3.9 重启 marker 与截图临时文件

- `restart-marker.json`：`{ at, pid }`。`restart-app` 在启动辅助脚本前写入；`restart-status` 在下次加载读取并**总是删除 marker**，只在 marker 小于 3 分钟、早于当前进程启动时间、且 pid 不等于当前进程时返回 `restarted: true`。
- `restart-helper.ps1` / `restart-helper.log`：同名目录下，由 `restart-app` 写入 / 辅助脚本追加。
- 截图：Host 侧临时结果 JSON 与脚本在系统临时目录，抓取结束后清理；原生截图结果通过保存对话框写 PNG 或写剪贴板，不自动落到工作区。

---

## 4. 接口契约

### 4.1 通道

| 通道 | 所属包 | 模式 | 端点 |
|---|---|---|---|
| `/dsh-plugin-balance-usage` | balance | owner-only | `summary`、`balance`、`turns`、`calibrate`、`reset-calibration`、`set-settings` |
| `/dsh-plugin-sidebar-toolkit` | toolkit | owner-only | `capture-start`、`capture-status`、`capture-screen`、`crop-to-clipboard`、`screenshot-dispose`、`restart-app`、`restart-status` |

`summary` 的请求里 `timezoneOffsetMinutes` 必填（整数，-840..840）；`payload.force === true` 跳过缓存。没有 key 时 `balance` 返回 `{ status: 'error', code: 'no-key' }`，余额区据此提示。`turns` 的 `sessionId` 必须是非空、≤256 字符的字符串，失败返回 `{ status:'error', code }`。

### 4.2 `summary`（balance）

```js
{
  status: 'ok',
  generatedAt, timezoneOffsetMinutes,
  periods: {
    today, week, month, yesterday
  }, // 每个 period：input/output/cacheRead/cacheWrite/tokens/costCny/cacheSavedCny/
     // pricedTokens/unpricedTokens/models/sessions；today、yesterday 另含 hourly[24]
  daily: [ { date, tokens, costCny, ... } ],   // 最近 14 天
  sessionCount, unreadableSessions: [sessionId],
  pricing: { currency: 'CNY', highHours, offPeakFactor: 0.5 },
  settings: { version, thresholdCny },
  balanceHistory: [ { date, balance, currency, at } ],
  calibration: {...} | null,
  baseline: {...} | null
}
```

`calibration` 只暴露界面需要的字段：`coefficient / calibratedAt / since / deltaBalance / deltaSpend / currency`。`baseline` 暴露 `at / currency / spend`。缓存节省（`cacheSavedCny`）不乘校准系数。

### 4.3 `turns`（balance）

```js
{ status:'ok', sessionId, generatedAt, descendantCount, unreadableDescendants, turns:[ TurnRow ] }
```

不变量：`Σ turns.tokens` = 父自身 + 全部后代；返回全部父轮行（含零用量轮）以支持序号回退。`TurnRow` 含 `turn / input / output / cacheRead / cacheWrite / tokens / costCny / tokensSelf / tokensDelegated / costSelf / costDelegated / self / delegated / costsSelf / costsDelegated / spawned / spawnedCount / delegatedFrom / overflow` 等。

### 4.4 截图与重启（toolkit）

| 端点 | 作用与返回 |
|---|---|
| `capture-start` | 启动原生截图会话。成功 `{ status:'ok', captureId }`；原生不可用或失败返回 `{ status:'error', code, detail }`（`native-unavailable` 会触发应用内回退） |
| `capture-status` | 查询/结束原生抓取：`{ status:'running' }`；`{ status:'done', action:'copy'|'save'|'cancel', path? }`；或错误（`capture-not-found`、`timeout` 等）。客户端 500ms 轮询，Host 上限 5 分钟 |
| `capture-screen` | 应用内回退：截整个虚拟桌面，返回 `{ status:'ok', shotId, width, height, previewWidth, previewHeight, previewDataUrl, source }`，失败返回 `{ status:'error', code, detail }`（`powershell-unavailable`、`capture-failed`、`too-large` 等） |
| `crop-to-clipboard` | 对 `shotId` 的选区做裁剪并复制到剪贴板；失败返回 `shot-not-found` / `invalid-rect` / `clipboard-failed` 等 |
| `screenshot-dispose` | 丢弃一个 shot 的临时状态；幂等 |
| `restart-app` | 写 `restart-helper.ps1` 与 `restart-marker.json`，通过 WMI `Win32_Process.Create` 启动辅助脚本；返回 `{ status:'ok' }` 或 `{ status:'error', code:'restart-failed' }` |
| `restart-status` | 读取并删除 marker；返回 `{ restarted: boolean }`。下次加载时客户端据此提示「已重启成功」 |

**重启语义**（Windows）：辅助脚本延迟约 1.2s，读取 `$DSH_NODE_EXECUTABLE`（缺省用 `process.execPath`），遍历终止所有 `DeepSeek Harness.exe`，等待退出后重新启动。**正在运行的任务会被中断**；客户端先弹确认，禁止改成自动重启。日志行：`start exe=…`、`stop failed: …`、`killed remaining=…`、`restarted`。

**截图语义**（Windows）：PowerShell 5.1 `-STA` WinForms 遮罩覆盖 `SystemInformation.VirtualScreen`（含负坐标/多显示器），支持框选、下载/保存、确认/复制、取消（Enter/Esc/右键等）；保存走 SaveFileDialog 写 PNG，复制走 `Clipboard.SetImage`。不自动写文件；临时文件清理。原生不可用（`native-unavailable`）时客户端回退到 `capture-screen` 的应用内选区。`native-capture.ps1` 是 `packages/sidebar-toolkit/` 的包内资源。

**旧文档与当前端点的区别**：旧版开发文档列出的 `save-screenshot`（自动写到工作区 `screenshots/`）与 `get-settings` 不是当前端点——设置通过 `summary.settings` 读取、`set-settings` 写入；截图不再自动落盘。1.0.0 的通道端点以上表为准，修改端点时同步更新本表与 `verify.mjs` 的跨包 token。

---

## 5. 前端集成

### 5.1 插槽

balance（`packages/balance-usage/client.js`）：

| 插槽 | id / key | order | 作用 |
|---|---|---|---|
| `sidebar.panellist` | `dsh-plugin-balance-usage` | 30 | 左侧栏入口 + 悬停卡 |
| `main` | `dsh-plugin-balance-usage`（key） | — | 完整页 |
| `conversation.chat.turnTail` | `balance-usage-turn` | 50 | 每轮结束行 |

toolkit（`packages/sidebar-toolkit/client.js`）：

| 插槽 | id | order | 作用 |
|---|---|---|---|
| `sidebar.footer.action` | `sidebar-toolkit` | 20 | 侧栏底部工具条（锚点、折叠/隐藏/恢复圆点、工具按钮；locale `sidebar.toolkit`） |

工具条不注册 `main` 页面。工具注册表是 `client.js` 的 `apply(ctx)` 里的 `tools` 数组（搜 `// Tool registry`，1.0.0 约在 723 行）；工具对象为 `{ id, icon, title, onClick }`。工具条 UI 文案在 `client.js` 顶部的 `DICTIONARIES`（`zh` / `en`）里，`locale/*.json` 只有 meta。详见 [MAINTAINING.md](MAINTAINING.md) 第 2 节。

### 5.2 本机消耗表

五行 × 四列（今日 / 本周 / 本月 / 占比）。

- **全表统一 12px**，右对齐、`tabular-nums`、`nowrap`，总数不放大
- 占比按今日总 Token；CSV 导出三个周期各自占比
- 今日列只在**昨日同指标 > 0 且今日有数据**时渲染 `↑/↓` 第二行；否则完全不渲染，不占高度
- 340px 卡片内容宽 304px，列宽 60.8 / 63.8 / 63.8 / 63.8 / 51.7px；最紧的「缓存写入」在 12px 雅黑下 48px，留 2.5–5px 余量
- 外层 `overflow-x: auto` + `min-width: 294px`：更窄时横向滚动，绝不叠字

### 5.3 数字格式

`< 1万` 千分位精确；`1万–1亿` → `1.25 万`；`≥ 1亿` → `2.15 亿`；英文 K/M/B。悬停显示精确值 + 科学计数法（例如 `214,691,562（2.15×10⁷）`；示例值必须用工具算，别口算指数）。

### 5.4 缓存命中环形图

纯 SVG 128px，双口径可切（命中/未命中、输入/输出/缓存）。

- 命中色 `#3B82F6` 蓝，未命中色 `#F5C518` 黄（固定色值，不随主题变）
- 中心显示命中率；零值画 `—`，不画整圆
- **缓存省了多少钱**：`cacheRead × (inputMiss − inputHit) × 分时因子 / 1e6`，`deepseek-flash` 每百万省 ¥1.96；**不叠加校准系数**（价差反事实，不是账单）

### 5.5 平台余额卡

纵向排列，宽 304px：

| 块 | 高度估算 | 说明 |
|---|---|---|
| 余额 + 赠送/充值 + 更新时间 | ~120px | 低于阈值时数字标警示色 |
| 校对 / 重设基准 | ~70px | 见 §5.7 |
| 7 天消耗柱 + 余额折线 | ~185px | 双轴；缺数据的日期留空不连线 |
| 还能用几天 | ~60px | 余额 ÷ 近 7 天日均；< 3 天警示；日均 0 显示 `—` |
| 今日消耗占余额 | ~60px | 细进度条 + 百分比 |
| 告警阈值 | ~79px | 可输入并保存 |

> 左卡约 574px。**「今日按模型」在右侧消耗卡**（环形图下），右卡约 674px，两列差约 100px。两列 `align-items: start`，各自按内容结束，不用边框补空白。以上为 0.x 到 1.0.0 的布局估算，实际以渲染为准。

### 5.6 工具条（toolkit）

- 位于侧栏底部、Settings 上方（`sidebar.footer.action`），通过 portal 定位到锚点；折叠后变成 20px 把手，展开时按工具数量计算高度；隐藏后留下 12px 恢复圆点。
- 状态存 `localStorage`：`sidebar-toolkit:toolbar:collapsed` / `sidebar-toolkit:toolbar:hidden`（`'1'`/`'0'`）。**旧版键 `balance-usage:toolbar:*` 不再读取。**
- 每个工具渲染一个 24px 图标按钮；同一时刻只运行一个工具（`busy`），运行中显示 spinner；`onClick` 返回 `{ tone, text }` 显示 toast（4 秒自动消失、可手动关闭），抛异常显示通用失败。
- 首次挂载时调用 `restart-status` 检查 marker；`restarted === true` 时显示「已重启成功」。
- 截图工具：先试 `capture-start` → 轮询 `capture-status`；`native-unavailable` 或启动失败时走 `capture-screen` 应用内回退。重启工具：确认后调 `restart-app`，成功后显示「正在重启…」。

### 5.7 校对按钮

| 状态 | 按钮 | 点击后 |
|---|---|---|
| 无基准 | `校对` | 建立基准 |
| 有基准无系数 | `再次校对` | 计算并保存系数 |
| 已校准 | `已校准 ×0.87` + `重设基准` | 重新对账 / 清空 |
| 无 key | 置灰 | 悬停说明 |

### 5.8 降级矩阵

| 缺失条件 | 行为 |
|---|---|
| `turns` 不可用 / 匹配不到 | 本会话数字 + 行尾 `*` |
| 本轮 token 拿不到 | 整行不渲染 |
| 无 API key | 余额提示、校对置灰 |
| 昨日无数据 | 环比整行不渲染 |
| 余额历史不足 | 折线只画有的点，缺日留空 |
| 指标为 0 | 表格 `—`，环形图不画圆 |
| 校准文件损坏 | 当作未校准 |
| PowerShell / 原生截图不可用 | 回退到应用内选区（`native-unavailable`） |
| 截图/保存失败 | 错误 toast 显示 code/detail |
| 工具条隐藏 | 锚点留恢复圆点；可点它或清 `sidebar-toolkit:toolbar:hidden` |
| 重启辅助脚本失败 | 应用可能未重启；查看 `restart-helper.log`（RPC 只报告启动 helper 之前的失败） |

**总原则**：缺失不许显示 `0` 或伪造值。

---

## 6. 关键设计决策（ADR）

| 编号 | 决策 | 理由 | 代价 |
|---|---|---|---|
| ADR-1 | 悬停挂左侧栏图标 | 头像点击区被账号菜单占用 | 位置与预期有偏差 |
| ADR-2 | 每轮费用走 Host RPC | 计价函数唯一 | 每轮一次 RPC |
| ADR-3 | 折线/环形图手写 SVG | 发布物少依赖 | 只支持这几种图 |
| ADR-4 | 不内置 key、不提供后台链接 | 分发安全 | 用户自备 key |
| ADR-5 | `daily` 在 Host 聚合 | 前端无跨天原始事件 | Host 多一次扫描 |
| ADR-6 | 校对用整体系数 | 官方无价格接口 | 需两次读数 |
| ADR-7 | 子代理按时间窗归属 | 单轮加总等于总额 | 父轮后仍在跑的 overflow |
| ADR-8 | 折叠展示但总额不重算 | 折叠是展示层级 | 父行小计是展示值 |
| ADR-9 | 双主键 + 顺序回退 + 失败显式 | 上游基准不可靠 | 多一点回退逻辑 |
| ADR-10 | 环比用昨日同一时刻 | 比整日不公平 | 多一个 `yesterday` 周期 |
| ADR-11 | 缓存省钱不叠加校准 | 价差反事实，不是账单 | 两套口径需注明 |
| ADR-12 | 余额历史按日快照 | 曲线需要时间序列，实时余额只有一个点 | 新装用户头几天只有一两个点 |
| ADR-13 | 工具条独立成 `dsh-plugin-sidebar-toolkit` + 工具注册表 | 小工具会持续增加，不应和额度面板绑定；每个工具只需一条注册项 | 多一个包、一个通道和一套文档 |
| ADR-14 | 元 bundle `dsh-plugin-suite` + GitHub-only + 手动更新 | 一次安装两个包；不引入 npm 发布与自动更新 | 套件依赖用 GitHub tag/path；首次 Git 配置前不能装套件；与独立包互斥 |
| ADR-15 | 拆分时保持重启 marker/helper/log 在原数据目录 | 升级兼容：旧文件可读、无需迁移 | 目录名（balance-usage）与工具条包名不完全对应，需在文档说明 |
| ADR-16 | 截图不再自动写工作区文件，只去剪贴板或用户选择的 PNG | 隐私与避免无意识落盘 | 少了“一键保存到固定目录”的便利 |

---

## 7. 打包与分发

### 7.1 仓库布局

| 路径 | 说明 |
|---|---|
| `packages/balance-usage/` | `index.js` Host、`client.js` Client、`cordis.patch.yml` 单行 insert、`locale/*.json`、`icon.svg`、`README.md` |
| `packages/sidebar-toolkit/` | 同上 + `native-capture.ps1`；`cordis.patch.yml` 插入 `dsh-plugin-sidebar-toolkit` |
| `packages/suite/` | `index.js`（`export {};`）、`cordis.patch.yml` 插入两行、`locale/*.json`、`icon.svg`、`README.md`、`package.json`（GitHub 依赖） |
| `tools/` | `verify.mjs`、`configure-github.mjs`、`release.mjs`、`export-personal.ps1`、`md2html.mjs` |
| `docs/` | 本文件、CALIBRATION、CHANGELOG、STATUS、ROADMAP、MAINTAINING、MIGRATION、HANDOFF、生成的 PDF |
| 根目录 | `AGENTS.md`、`README.md`、`README.zh.md`、`LICENSE`、`.gitignore`、`package.json`（private workspace 根） |

> 0.x 根目录旧文件（`index.js`、`client.js`、`cordis.patch.yml`、`locale/`、`native-capture.ps1`）不属于 1.0.0 的包内容；如果还在，请忽略并在合适时清理。

### 7.2 清单契约

- 每个包的 `package.json` 有 `name`、`version`、`type: module`、`license`、`exports`、`files`、`engines.dsh: ^0.3.0-rc.1`、`dsh.bundle.patch`、`dsh.client`（balance/toolkit）。
- `exports` 暴露 `.`、`./client`（balance/toolkit）、`./locale/*.json`、`./icon`；suite 暴露 `./cordis.patch.yml`。
- `files` 白名单包含源码、locale、icon、README 和 toolkit 的 `native-capture.ps1`；不打包 `docs/` 或开发脚本。
- 套件依赖只能写成 `github:<owner>/<repo>#v<tag>&path:/packages/<dir>`；`configure-github.mjs` 负责占位符替换，`release.mjs` 负责改 tag，`verify.mjs` 校验这些规则。

### 7.3 分发与更新

```sh
# 用户安装套件（GitHub 仓库建好、tag 推送后）
# DSH 插件页 → 添加插件 → github:<owner>/<repo>#v1.0.0
# 独立包：github:<owner>/<repo>#v1.0.0&path:/packages/balance-usage 等

# 维护者发布（详见 MAINTAINING.md 第 5 节）
node tools/configure-github.mjs <owner>/<repo>   # 仅首次
node tools/verify.mjs
node tools/release.mjs <version>                   # 提交 + tag；不推送
git push origin HEAD && git push origin v<version> # 需用户同意
```

更新是手动的：用户安装新 tag（替换旧条目），没有自动更新。仓库已发布到 https://github.com/GLSYCOSMIC/dsh-plugin-suite；GitHub 端到端安装仍待验证等状态见 [STATUS.md](STATUS.md)。

---

## 8. 安全与隐私

| 风险 | 处置 |
|---|---|
| 密钥泄漏 | 包内无 key，运行时经 `ctx.deepseekAuth` 取用；仓库不含凭据 |
| 身份冒用 | 每人看到自己的余额 |
| 数据外流 | 仅余额请求离开本机；截图只在剪贴板/用户选择的文件；无遥测 |
| 横向越权 | 两条 RPC 通道都是 owner-only |
| 分发泄漏作者环境 | 发布前跑 `node tools/verify.mjs`，扫描个人路径、用户名、旧本地插件 id、本地 view 包名、疑似密钥 |
| 个人数据误入仓库 | `.gitignore` 排除 `node_modules/`、`*.log`；个人数据在 `$DSH_HOME` 与工作区其他目录，文档说明（MIGRATION） |

---

## 9. 已知限制

| 限制 | 影响 | 计划 |
|---|---|---|
| 单价写死 | 调价需发版 | 做 config 项（ROADMAP Later） |
| 节假日未建模 | 偏高（校准吸收） | 待定 |
| 只统计本机会话 | 他机消耗不计入且污染校准 | 不计划 |
| 费用是估算 | 与账单有偏差 | 不计划 |
| 校准需两次读数 | 首次只建基准 | 已规划自动对账 |
| overflow 归最近轮 | 父轮后仍在跑的子代理只能落最后一轮 | 不计划 |
| 余额历史从首日开始 | 初期折线只有一两个点 | 随使用自然补全 |
| 原生截图/重启仅 Windows | macOS/Linux 无原生实现；截图有应用内回退，重启无 | Next 候选（ROADMAP） |
| 套件依赖 GitHub tag | 套件安装需要访问 GitHub 的对应 tag；仓库已发布并配置 | 已解决（端到端安装仍待验证） |
| 套件与独立包互斥 | 同时启用会重复 | 文档与检查（不做自动检测） |
| 手动更新 | 用户需自己安装新 tag | 用户选择；不做自动更新 |
| GitHub 端到端安装未验证 | 第一条真实安装路径尚待验证 | STATUS 的待办 |
| 像素级效果依赖用户目视确认 | 自动化测试不覆盖真实渲染 | 实机检查（MAINTAINING 第 4 节） |

---

## 10. 验证记录

**0.x（拆分前）历史记录**（保留，不代表 1.0.0 现状）：

| 项 | 结果 |
|---|---|
| 语法检查（两变体 4 文件） | 通过 |
| Host：日桶、turn 聚合、分时计价、owner 校验 | 通过 |
| 校准状态机、clamp、原子持久化 | 通过 |
| 子代理归属：快照 138,519,008 / 实时 214,691,562 | `turns` 求和一致，与 `summary` 相等 |
| `delegatedFrom` 与来源轮 | 每行合计与 `tokensDelegated` / `costDelegated` 对得上 |
| 表格边界：零值 / 超大数 / 单周期为空 | 通过 |
| 环比：昨日 0 时 0 个 delta，有数据时正常显示 | 通过 |
| 余额历史：30 天、同日覆盖、损坏当空 | 通过 |
| 设置：阈值读写、原子写、默认 50 | 通过 |
| 两变体归一化逐字符比对 | 一致 |
| 发布版扫描（含 PDF） | 零命中 |
| 真实浏览器像素渲染 | 未执行（沙箱禁止启动无头浏览器） |
| `getDisplayMedia` 实际取帧 | 未执行（需要真人点击并选择窗口） |
| 余额历史真实增长 | 等待真实使用 |

**1.0.0 拆分后**：不要在这里抄一份会过期的清单；**当前验证结果、未验证项和下一步以 [STATUS.md](STATUS.md) 为准**。每次发版前 `node tools/verify.mjs`（以及 `--strict`）必须通过；实机安装/刷新/重启/截图/重启检查由维护者或用户执行并记入 STATUS。

---

## 11. 开发过程中踩到的坑

1. **npm `latest` 不等于运行时版本**，必须显式 `@<running DSH version>`。
2. **插件包目录常在沙箱之外**，子代理写不进 profile。
3. **Client 半不是"注册就出现"**，先刷新再怀疑代码。
4. **Host 半改文件不会热替换**，重启才是确定解。
5. **金额计算的唯一性比代码复用更重要**。
6. **文档会被"顺手重写"**。根因是子代理的发布目录里带着它自己的旧版文档，复制时覆盖了主文档。**解决方式：复制时排除 `docs/`（或至少 `docs/DEVELOPMENT.md`）。**
7. **会话日志是 zstd 压缩的 JSONL**，排查统计先解压看事实。
8. **查表错一行，现象就变成"功能没做"**，必须靠"失败可见"来防。
9. **口算指数会错**（把 21,469,156 写成 `2.15×10⁸`，应为 `10⁷`），示例值要用工具算。
10. **沙箱禁止捕获子进程输出**（命名管道 EPERM）。要跑脚本，用点源 `. script.ps1`，别用管道。
11. **拆分后本地装不了 `packages/suite`**：它的依赖是 GitHub 规格；开发只装 `packages/balance-usage` 和 `packages/sidebar-toolkit`，套件等仓库推送后再验证。
12. **套件和独立包会为同一插件插入不同行**：同时启用就重复。切换时先禁一边，再启另一边。
13. **工具条偏好键改名会重置用户状态**：`balance-usage:toolbar:*` → `sidebar-toolkit:toolbar:*`；这类兼容性变化必须写进 CHANGELOG，不能悄悄改。
14. **根目录旧文件容易误导**：0.x 的 `index.js`/`client.js` 在拆分期间可能还在；新代码/文档只认 `packages/*`，不要复制旧引用。

---

## 12. 路线图

待办统一在 [ROADMAP.md](ROADMAP.md)（Now / Next / Later / Parked，明确不是承诺）。旧版本文档里的平衡项已并入该文件；完成后在 STATUS/CHANGELOG 中反映。

---

## 附录 A · 文件清单

| 路径 | 说明 |
|---|---|
| `AGENTS.md` | agent / 维护者入口：阅读顺序、契约、不变量、命令、验证清单、已知缺口 |
| `README.md` / `README.zh.md` | 公开说明（英文 / 中文） |
| `LICENSE` | MIT |
| `packages/balance-usage/index.js` | Host：日志折叠、后代归属、计价、余额与历史、校准、设置 |
| `packages/balance-usage/client.js` | Client：侧栏入口、悬停卡、完整页、逐轮行、校准控件 |
| `packages/balance-usage/cordis.patch.yml` | 单行 insert（`dsh-plugin-balance-usage:usage`） |
| `packages/balance-usage/locale/*.json` | meta 标题/描述（中英文） |
| `packages/sidebar-toolkit/index.js` | Host：截图、剪贴板、重启 RPC |
| `packages/sidebar-toolkit/client.js` | Client：工具条、工具注册表、截图/重启工具 |
| `packages/sidebar-toolkit/native-capture.ps1` | 原生截图遮罩（Windows PowerShell 5.1） |
| `packages/sidebar-toolkit/cordis.patch.yml` | 单行 insert（`dsh-plugin-sidebar-toolkit`） |
| `packages/suite/index.js` | `export {};` |
| `packages/suite/cordis.patch.yml` | 插入两个包的 Loader 行 |
| `packages/suite/package.json` | GitHub 依赖（tag + path） |
| `tools/verify.mjs` | 仓库检查（语法/JSON/包契约/跨包残留/敏感模式/占位符 strict） |
| `tools/configure-github.mjs` | 替换占位符、写 repository 元数据 |
| `tools/release.mjs` | 升版本、改套件依赖、strict verify、提交、tag |
| `tools/export-personal.ps1` | 用户手动个人数据备份（只复制） |
| `tools/md2html.mjs` | Markdown → 可打印 HTML（PDF 前置步骤） |
| `docs/STATUS.md` | 带日期的现状快照 |
| `docs/ROADMAP.md` | 未承诺的候选清单 |
| `docs/MAINTAINING.md` | 操作手册 |
| `docs/MIGRATION.md` | 个人数据与换机 |
| `docs/HANDOFF.md` | 新会话接手提示 |
| `docs/CALIBRATION.md` | 对账校准设计 |
| `docs/CHANGELOG.md` | 变更记录 |
| `docs/dsh-plugin-balance-usage-docs.pdf` | 生成的文档 PDF（可能晚于 Markdown） |

每个文件的行数随发布变化，不在此固定。

## 附录 B · 术语

| 术语 | 含义 |
|---|---|
| Bundle | 一组 Loader 行的打包单元 |
| Host 半 / Client 半 | Node 进程内 / 浏览器内的插件部分 |
| Slot | 界面命名挂载点 |
| Turn | 一次请求到回答完成的回合 |
| `turn-tail` | Turn 结束时发布的本轮 token 用量 |
| 后代会话 | `parentSession` 链指向当前会话的会话 |
| overflow | 子代理事件落在所有父轮窗口之外时的标记 |
| 来源轮 | 子会话首个 `turn/start` 所在的父轮，用 `⟳` 标记 |
| 校准系数 k | 平台区间扣费 ÷ 本机区间估算 |
| 套件（suite） | 同时安装 balance 与 toolkit 的元 bundle，与独立包互斥 |
| 工具注册表 | toolkit 客户端里的 `tools` 数组；每个元素 `{ id, icon, title, onClick }` |
| 重启 marker | `restart-marker.json`，用于下次加载确认「已重启成功」 |
