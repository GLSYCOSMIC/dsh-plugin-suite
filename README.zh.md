# DeepSeek Harness 插件套件 —— 额度与消耗 + 侧栏工具条

[English](README.md)

一个由三个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）插件组成的 monorepo：

- **额度与消耗**（`dsh-plugin-balance-usage`）：面板本体——平台余额、本机 token 消耗、趋势、含子代理归属的逐轮费用，以及对账校准。
- **侧栏工具条**（`dsh-plugin-sidebar-toolkit`）：可折叠的侧栏工具条，带原生多屏截图与一键重启 DSH；围绕「工具注册表」设计，后续可以持续添加小工具。
- **套件**（`dsh-plugin-suite`）：一个元 bundle，用一条插件记录同时安装上面两个包。

> **仓库：** [GLSYCOSMIC/dsh-plugin-suite](https://github.com/GLSYCOSMIC/dsh-plugin-suite) · 最新发布：[`v1.0.0`](https://github.com/GLSYCOSMIC/dsh-plugin-suite/releases/tag/v1.0.0)

## 包含什么

### 额度与消耗面板

左侧栏一个入口：

- **鼠标悬停**：今日 token 消耗的 24 小时柱状图、今日合计、缓存命中率、估算花费。
- **点击进入**：完整页，显示你自己 DeepSeek 平台的账户余额，以及这台电脑今日 / 本周 / 本月的消耗；本机消耗是五行纵向表（总 Token / 输入 / 输出 / 缓存命中 / 缓存写入），紧凑数字悬停看精确值 + 科学计数法，今日带昨日同期箭头；另有纯 SVG 缓存环形图、按模型 / 会话拆分和最近 14 天折线图。
- 余额卡还带近 7 天消耗 / 余额双轴图、按近期日均估算的可用天数、今日消耗占余额、按模型占比（最多 4 个 + 其他），以及可编辑的余额告警阈值；人民币余额偏低时余额数字标警示色，侧栏入口冒红点。
- 每条回复结束后另有一行**本轮用量**（`本轮 138.2k tok · ¥0.21（含子代理 112.4k）`）；悬停分「本会话 / 子代理」两栏，各看输入、输出、缓存命中、缓存写入的 token 与费用。
- 派了子代理的那一轮行尾带 `⟳`；后续轮次若含该后台子代理的消耗，悬停会注明「来自第 N 轮启动」；表格可导出带 UTF-8 BOM 的 CSV，点任意数字复制精确值。
- 页面提供**「校对」**：用平台真实余额变化对账校准估算并应用系数；徽标会注明校准后的数字仍是估算。

### 侧栏工具条

每个页面侧栏底部、Settings 上方有一个小型工具条（1.0.0 之前住在额度与消耗包里；现在有独立的包、通道和 locale 命名空间）：

- 可折叠（20px 折叠把手）、可隐藏；隐藏后在锚点留一个 12px 半透明恢复圆点。折叠 / 隐藏状态存在 `localStorage` 的 `sidebar-toolkit:toolbar:collapsed` 与 `sidebar-toolkit:toolbar:hidden` 里。
- **截图**：Windows PowerShell 5.1 `-STA` WinForms 遮罩，覆盖整个虚拟桌面（含全部显示器与负坐标），支持框选和图标按钮（下载 / 保存、确认 / 复制、取消）。结果写入剪贴板，或通过保存对话框写成 PNG；不自动写文件，临时文件会清理。PowerShell / 原生截图不可用时回退到应用内框选。遮罩脚本是工具条包内的 `native-capture.ps1`。
- **重启 DSH**：先弹确认，然后 Host 写入 marker，并通过 WMI `Win32_Process.Create` 启动一个 PowerShell 辅助脚本，终止所有 `DeepSeek Harness.exe` 进程并重新拉起应用。下次加载时工具条消费 marker 并提示 `已重启成功`（英文界面为 `Restarted successfully`）。**正在运行的任务会被中断。** 辅助脚本、marker 和日志仍放在原来的数据目录（见下）。
- 工具条内置**工具注册表**：新工具通过「加一个工具模块 / 工具对象 + 一条注册表记录」接入，不需要重写工具条。详见 [docs/MAINTAINING.md](docs/MAINTAINING.md)。

### 套件

`dsh-plugin-suite` 自己没有 UI（`index.js` 就是 `export {};`）。它的 `cordis.patch.yml` 为上面两个包插入 Loader 行；`dependencies` 把两个包固定到某个 GitHub tag 加 `/packages/<目录>` 路径。普通用户从一条安装规格装整个套件。

## 包一览

| 包 | 目录 | 作用 | 安装规格 |
|---|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | 只有额度与消耗面板（不含工具条） | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage` |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | 侧栏工具条、截图、重启、工具注册表 | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit` |
| `dsh-plugin-suite` | `packages/suite` | 同时安装两个包的元 bundle | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0` |

**只装套件，或者只装独立包，不要同时启用。** 套件和独立包会为同一批插件插入不同的 Loader 行，同时启用会出现重复的插件记录。从独立包切换到套件时，先关闭 / 移除独立包（反向同理）。

## 环境要求

- DeepSeek Harness `0.3.0-rc.1` 或更高，且在 `0.3` 线内（`engines.dsh` 为 `^0.3.0-rc.1`）。已在 Windows 上的 DSH `0.3.0-rc.1` 验证。
- 已保存 DeepSeek API key（仅余额区需要；没有 key 时消耗统计照常可用）。
- **原生截图与一键重启需要 Windows**。其余部分（面板、数据聚合、应用内截图回退）跨平台；DSH Desktop 与 Web 都能渲染面板和工具条。重启辅助脚本和原生截图遮罩依赖 Windows PowerShell 5.1，重启没有非 Windows 实现。
- Node.js 只用于仓库的 `tools/*.mjs` 脚本，插件运行时不需要。

## 安装

### A. 从 GitHub 安装

1. 在 DSH 打开 **插件 → 添加插件**，粘贴：

   ```text
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0
   ```

   这会安装套件（两个包）。只装其中一个独立包时粘贴：

   ```text
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit
   ```

   等价的命令行（参数会随 DSH 版本变化，以 `dsh plugin --help` 为准）：

   ```sh
   dsh plugin --profile <profile> install "github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0"
   ```

2. 在 **插件** 页确认插件记录，然后按 `Ctrl+R` / `Cmd+R` 刷新窗口；如果 Host 半之前已经加载过，重启 DSH。

维护者：仓库坐标已配置完成。发版步骤见 [docs/MAINTAINING.md](docs/MAINTAINING.md)；首次发布的原始清单保留在 [docs/PUBLISHING.md](docs/PUBLISHING.md)。

### B. 本地开发安装

在 DSH 打开 **插件 → 添加插件 → 本地目录**，选择 `packages/balance-usage` 和 / 或 `packages/sidebar-toolkit`。开发时请安装独立包：`packages/suite` 会从 GitHub tag 解析它的两个包，主要用于最终用户安装。

本地安装使用的就是包目录本身，所以改完代码后刷新 / 重启即可测试正在编辑的代码。安装完成后，记录会出现「插件」页；Client 改动后刷新窗口，Host 改动后重启 DSH。

## 手动更新

没有自动更新。更新方式：

- 用新 tag 的同一形式安装，例如 `github:GLSYCOSMIC/dsh-plugin-suite#v1.1.0`。
- 用新版本**替换**已有的套件记录；不要让套件和两个独立包同时启用。
- `$DSH_HOME/plugin-data/balance-usage/` 下的数据跨版本保留。工具条的折叠 / 隐藏偏好不会从 0.x 继承：`localStorage` 键从 `balance-usage:toolbar:*` 改成了 `sidebar-toolkit:toolbar:*`，所以工具条会重置为展开 / 显示一次。
- 回滚就是重新安装旧 tag，详见 [docs/MAINTAINING.md](docs/MAINTAINING.md#6-回滚)。

## 数据、隐私与不包含的东西

| 数据 | 来源 | 是否离开本机 |
|---|---|---|
| 账户余额 | 用**你自己**在 DSH 里保存的 API key 请求 `GET https://api.deepseek.com/user/balance` | 是，就这一个请求，带你的 key |
| Token 消耗 | 这台电脑的 DSH 会话日志（Host 经 `sessionQuery` 读取） | 否 |
| 截图 | 本机捕获；只去你的剪贴板或你选择的 PNG 文件 | 否 |
| 重启 | 本机进程控制 | 否 |

插件**不携带任何 API key、账号标识、遥测或后台链接**。每个人看到的都是自己的余额，因为请求用的是那台机器上已保存的 key，其余数据不会发往任何地方。

这些插件拥有的文件（都在 `$DSH_HOME/plugin-data/balance-usage/` 下；`$DSH_HOME` 缺省为 `~/.dsh`）：

| 文件 | 写入方 | 用途 |
|---|---|---|
| `settings.json` | 额度与消耗包 | 余额告警阈值 `{ version, thresholdCny }`，默认 50 |
| `calibration.json` | 额度与消耗包 | 对账基准 + 校准系数 |
| `balance-history.json` | 额度与消耗包 | 每个本地日期一条 CNY 余额快照，保留 30 天 |
| `restart-marker.json` | 侧栏工具条包 | 供下次加载确认重启成功的握手文件 |
| `restart-helper.ps1` | 侧栏工具条包 | 生成的 PowerShell 辅助脚本（终止并重启 DSH） |
| `restart-helper.log` | 工具条辅助脚本 | `start exe=…`、`killed remaining=…`、`restarted` 排查日志 |

截图临时文件放在操作系统临时目录并会清理；截图本身只会写到你在保存对话框里选择的位置。

**本仓库 / 套件不包含：** API key / 登录凭据（由 DSH 保存，需要你自己输入）、技能（`screenplay`、`code-plan-review`、`long-term-memory`）、7 个官方插件（`terminal`、`session-search`、`timeline`、`inspector`、`voice-input`、`session-auto-resume`、`feishu`）、运维脚本（`disk-check`、`dsh-data-migrate`），以及你的个人设置 / 记忆 / 会话。个人文件备份见 [docs/MIGRATION.md](docs/MIGRATION.md)。

## 消耗怎么算

- 只统计模型已提交的 `assistant/message` usage，输入、输出、缓存读、缓存写四项 token 相加。
- `input` 是未命中缓存的输入部分。侧栏悬停卡的命中率是 `cacheRead / (input + cacheRead)`；本机消耗环形图把未命中定义为 `input + cacheWrite`，所以中心是 `cacheRead / (cacheRead + input + cacheWrite)`。分母为 0 时显示 `—`。
- 分叉会话继承的前缀事件会跳过，不会被重复计费。
- 已落盘的会话日志不可变，所以每个日志只解析一次，只有仍在运行的会话会重读。
- 今日 / 本周 / 本月按浏览器本地时区划分。
- 表格的占比列是「该指标 ÷ 今日总 Token」；CSV 同时导出三个周期各自的占比。昨日同期是昨日 00:00 到昨日同一时刻（不是昨日整天），并带独立的 hourly 桶；昨日为零时显示 `—`，不显示 ∞。
- 缓存节省按 `cacheRead ×（输入未命中单价 − 缓存命中单价）× 分时因子 / 1e6` 逐事件累计，直接用现有价格表与分时规则；该反事实金额不叠加校准系数。
- 本轮用量行读取 Chat 数据中已发布的本轮精确 usage，并向 Host 查询该会话的逐轮费用；Host 用与页面同一个计价函数和分时规则计算。
- 子会话通过 `parentSession` 递归发现，消息按时间归入父会话对应的 turn 窗口；父会话结束后的子代理消耗归入最后一轮并标记 `overflow`。每行用 `tokensSelf` / `tokensDelegated` 拆分，页面总额仍对每份日志只算一次。
- 每行还带 `spawned`（子会话首个 `turn/start` 落在该父轮）和 `delegatedFrom`（来源轮 → 该行实际落到的 tokens / 费用）；来源轮按子会话首个 `turn/start` 归属。
- 单轮行优先用完成轮数据自身的 turn（日志基准）查 Host 行，未命中再按轮序对齐；若 RPC 失败或有后代却匹配不到行，保留本会话数字并在行尾标 `*`，悬停说明子代理数据不可用。
- 页面「按会话」把子会话缩进折叠到父行下并标注「子代理」；父行显示父 + 后代的合计。若所选周期内父会话没有用量、没有父行，子会话作为顶层行显示，不会被隐藏。

## 估算花费

按 DeepSeek 官方 API 价格估算，单位是人民币 / 百万 token，覆盖 `deepseek-flash`（含旧的 `deepseek-v4-flash` 名称）与 `deepseek-v4-pro`。工作日 09:00–12:00、14:00–18:00（北京时间）按原价，其余时段按半价。未建模中国法定节假日；没有价格的模型只计 token、不计费用。

费用列是横向比较用的，不是账单。准确数字以平台账单页为准。

## 对账校准

官方没有价格接口，单次余额也推不出消耗，所以校准用**两次读数**：

1. 第一次点**校对**：记录基准——所选钱包余额与本机累计原始估算；
2. 产生更多消耗后再点一次：`系数 = (基准余额 - 当前余额) / (当前本机估算 - 基准本机估算)`，并 clamp 到 `[0.25, 4]`。Host 把所有金额乘以该系数；前端不自行乘。

如果余额增加（充值 / 赠送）或任一变化太小，本次不校准，页面会说明原因。**重设基准**会清空基准与系数。校准后的数字仍是估算，不是官方账单：系数吸收价格、分时、节假日与缓存计价偏差，但无法区分其他设备、赠送或缺失的会话日志。

状态原子写入 `$DSH_HOME/plugin-data/balance-usage/calibration.json`；读取失败一律视为未校准。设计细节见 [docs/CALIBRATION.md](docs/CALIBRATION.md)。

## 出错时

| 情况 | 表现 |
|---|---|
| 没有保存 key | 余额区提示需要 key，消耗统计正常 |
| key 被拒绝 | 报出拒绝原因，不重复使用该凭据 |
| 网络或平台错误 | 提供重试，消耗统计不受影响 |
| 会话日志读不了 | 跳过并提示有多少条未计入 |
| 本轮用量不可用 | 本轮行不渲染；仅费用不可用时保留精确 token 数，不伪造 0 费用 |
| 父轮结束后子代理还在跑 | 归入最后一轮并在明细标注；总额仍精确 |
| 周期内没有父会话行 | 子会话作为顶层行显示并保留「子代理」标签 |
| 单轮行匹配失败 / 子代理读取失败 | 保留本会话数字，行尾 `*`，明细注明不可用 |
| 校准期间余额增加 | 判定为充值 / 赠送，不校准；需重设基准 |
| 校准文件不可读 | 视为未校准；金额保持原始估算，页面照常工作 |
| PowerShell / 原生截图不可用 | 截图回退到应用内框选 |
| 截图或保存出错 | 错误 toast 显示失败 code / detail |
| 重启后没能拉起 | 应用可能没关闭，或关闭了但没重新启动；查看 `restart-helper.log`（`start exe=…`、`stop failed: …`、`killed remaining=…`）。RPC 本身只报告 helper 启动之前的失败 |
| 工具条被隐藏 | 侧栏锚点仍有恢复圆点；点它，或清除 `sidebar-toolkit:toolbar:hidden` 键 |

## 仓库结构

```text
AGENTS.md                         面向 agent / 维护者的入口（英文）
README.md / README.zh.md          本文件
LICENSE                           MIT
packages/
  balance-usage/                  dsh-plugin-balance-usage
  sidebar-toolkit/                dsh-plugin-sidebar-toolkit
  suite/                          dsh-plugin-suite
tools/
  verify.mjs                      语法 / JSON / 包契约 / 跨包残留 / 密钥检查
  configure-github.mjs            填入 GitHub 坐标与 repository 元数据
  release.mjs                     升版本 + 改套件依赖 tag、校验、提交、打 tag
  export-personal.ps1             用户手动运行的个人数据备份（只复制）
  md2html.mjs                     文档 Markdown → 可打印 HTML（用于 PDF）
docs/
  STATUS.md ROADMAP.md MAINTAINING.md MIGRATION.md HANDOFF.md
  DEVELOPMENT.md CALIBRATION.md CHANGELOG.md
  dsh-plugin-balance-usage-docs.pdf   生成的文档 PDF（可能晚于 Markdown）
```

## 文档

| 文档 | 语言 | 内容 |
|---|---|---|
| [AGENTS.md](AGENTS.md) | 英文 | agent 第一份阅读材料：阅读顺序、契约、不变量、命令、验证、已知缺口 |
| [docs/STATUS.md](docs/STATUS.md) | 中文 | 带日期的快照：已完成 / 待办 / 已知问题 / 下一步 |
| [docs/ROADMAP.md](docs/ROADMAP.md) | 中文 | Now / Next / Later / Parked 的想法（未承诺） |
| [docs/MAINTAINING.md](docs/MAINTAINING.md) | 中文 | 维护手册：加工具条工具、改额度与消耗包、发版、测试、回滚、排障 |
| [docs/MIGRATION.md](docs/MIGRATION.md) | 中文 | 个人数据、备份、换电脑 |
| [docs/HANDOFF.md](docs/HANDOFF.md) | 中文 | 新会话可直接粘贴的接手提示 |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | 中文 | 架构、数据口径、RPC 契约、前端插槽、ADR |
| [docs/CALIBRATION.md](docs/CALIBRATION.md) | 中文 | 对账校准设计 |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | 英文 | 变更记录 |
| [docs/RELEASE_NOTES_v1.0.0.md](docs/RELEASE_NOTES_v1.0.0.md) | 英文 / 中文 | 1.0.0 中英双文发布说明 |
| [SECURITY.md](SECURITY.md) | 英文 | 数据流、凭据隔离、漏洞报告 |
| [CONTRIBUTING.zh.md](CONTRIBUTING.zh.md) | 中文 | 贡献指南：issue、PR、本地测试、文档、发版边界 |
| [docs/PUBLISHING.md](docs/PUBLISHING.md) | 中文 | 第一次发布到 GitHub 的清单 |
| [packages/balance-usage/README.md](packages/balance-usage/README.md) | 英文 | 额度与消耗包说明 |
| [packages/sidebar-toolkit/README.md](packages/sidebar-toolkit/README.md) | 英文 | 工具条包、内置工具与注册表 |
| [packages/suite/README.md](packages/suite/README.md) | 英文 | 套件 bundle 及限制 |

## 参与贡献

欢迎提 issue 和 pull request。请先读 [CONTRIBUTING.zh.md](CONTRIBUTING.zh.md)（[English](CONTRIBUTING.md)）。安全漏洞请按 [SECURITY.md](SECURITY.md) 私下报告，不要公开提 issue。

## 许可

MIT，见 [LICENSE](LICENSE)。
