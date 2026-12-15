# 维护手册 · dsh-plugin 插件套件

| 项 | 值 |
|---|---|
| 适用版本 | 1.0.0（三个包同版本） |
| 目标运行时 | DSH `^0.3.0-rc.1`（当前验证环境：Windows 上的 `0.3.0-rc.1`） |
| 读者 | 任何接手维护的 agent 或人（假定零会话上下文） |
| 入口 | 先读 [`AGENTS.md`](../AGENTS.md)，再读 [`STATUS.md`](STATUS.md) → [`ROADMAP.md`](ROADMAP.md) → 本文 → [`DEVELOPMENT.md`](DEVELOPMENT.md) |

本文是**操作性手册**：加工具、改包、发版、回滚、排障。架构、数据口径、RPC 契约和 ADR 在 [`DEVELOPMENT.md`](DEVELOPMENT.md)，这里不重复；两者冲突时以代码和 `STATUS.md` 为准，并回头修文档。

---

## 0. 先做什么

```sh
# 在仓库根目录（当前工作区下的 dsh-plugin-balance-usage/）
git status                 # 先看清工作区里有什么，不要覆盖别人的改动
git log --oneline -10      # 最近提交与 release 记录
git tag                    # 已有版本 tag（1.0.0 起）
node tools/verify.mjs      # 当前基线是否健康
```

工作规则（详见 `AGENTS.md`）：不编辑用户 profile 里的已安装副本或 `$DSH_HOME` 下的文件；不把技能 / 官方插件 / 运维脚本加进本仓库；不推远程、不 force-push、不改已发布 tag，除非用户明确同意。

---

## 1. 包与契约速查

| 包 | 目录 | Host 通道 | Client locale 命名空间 | Loader 行 id | 数据 |
|---|---|---|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | `/dsh-plugin-balance-usage` | `balance.usage` | `dsh-plugin-balance-usage:usage` | `settings.json`、`calibration.json`、`balance-history.json` |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | `/dsh-plugin-sidebar-toolkit` | `sidebar.toolkit` | `dsh-plugin-sidebar-toolkit` | `restart-marker.json`、`restart-helper.ps1`、`restart-helper.log` |
| `dsh-plugin-suite` | `packages/suite` | 无（`index.js` 为 `export {};`） | 无 | 插入上面两个的套件行：`dsh-plugin-suite:sidebar-toolkit`、`dsh-plugin-suite:balance-usage` | 无自己的数据 |

- 所有数据都在 `$DSH_HOME/plugin-data/balance-usage/`；重启相关三个文件虽然归工具条包所有，也留在该目录（从 0.x 延续）。
- 侧栏面板 id：`dsh-plugin-balance-usage`。工具条挂在侧栏 `sidebar.footer.action` 插槽，id `sidebar-toolkit`、order 20、locale `sidebar.toolkit`。
- 工具条 localStorage 键：`sidebar-toolkit:toolbar:collapsed`、`sidebar-toolkit:toolbar:hidden`（值 `'1'`/`'0'`）；0.x 的 `balance-usage:toolbar:*` 不再读取。
- 套件和两个独立包**不能同时启用**（同一插件会出现两套 Loader 行）。
- 分发仅 GitHub；套件依赖形如 `github:<owner>/<repo>#v<tag>&path:/packages/<dir>`；当前发布仓库是 `GLSYCOSMIC/dsh-plugin-suite`。

`node tools/verify.mjs` 自动检查其中大部分：包名/目录、通道残留（跨包 token）、敏感模式、strict 模式的占位符。**不要绕过 verify；改规则要说明理由。** verify 的跨包 token 清单也会随拆分演进，新增跨包标识时记得同步到 `tools/verify.mjs`（该脚本由维护者维护）。

---

## 2. 如何新增一个工具条工具

工具条属于 `dsh-plugin-sidebar-toolkit`。它渲染一个 `tools` 数组，每个元素就是一个工具；新增工具 = 加实现 + 加一条注册表记录 + 加双语文案 + 验证 + 更新文档。

### 2.1 找到当前注册表

在 `packages/sidebar-toolkit/client.js` 里搜索 `// Tool registry`（在 `apply(ctx)` 内，1.0.0 约在 720 行附近）。1.0.0 的内置工具是 `screenshot` 和 `restart`。注册表形态：

```js
// Tool registry: add one object here for a new tool; the toolbar maps it.
const tools = [
  { id: 'screenshot', icon: cameraIcon, title: t('tools.screenshot'), onClick: screenshotTool },
  { id: 'restart', icon: /* svg */, title: t('tools.restart'), onClick: restartTool },
  // 新工具加在这里
]
```

如果后续把工具拆成独立模块（例如 `packages/sidebar-toolkit/tools/<id>.js`），契约不变：模块导出一个工具对象，`client.js` 里 import 后放进 `tools` 数组。**注册表位置变了就把本节和 `AGENTS.md` 第 7 节一起改掉。**

### 2.2 工具对象契约

```js
{
  id: 'unique-tool-id',        // 唯一；按钮 key 与忙碌状态都用它
  icon: h('svg', { ... }),     // 已渲染的元素（不是字符串）；通常 16px，currentColor
  title: t('tools.xxx'),       // 按钮 tooltip / aria-label，必须双语
  onClick: async () => { ... } // 异步；返回值，或抛异常
}
```

`onClick` 的结果由工具条统一消费（见 `run`）：

- 返回 `{ tone: 'success' | 'error' | 'warn' | 'info', text: string }` → 显示一条 toast（4 秒自动消失、可手动关闭）。
- 返回 `{ capture: { previewDataUrl, ... } }` → 打开应用内截图预览（截图专用路径）。
- 抛异常 → 工具条显示通用失败提示 `tools.failed`；更好的做法是在工具内部捕获并返回带 `code` 的错误文案。
- 返回 `undefined`/无 `text` → 不弹提示。

工具条在 `onClick` 执行期间显示 spinner，并把所有工具按钮置为忙碌（同一时刻只跑一个工具）。不要依赖工具条内部状态；需要界面反馈就返回 `{ tone, text }`。

### 2.3 步骤

1. **写逻辑**。纯 Host 能力（文件、进程、PowerShell）放在 `packages/sidebar-toolkit/index.js`，加一个 RPC endpoint；纯前端交互放在 `client.js`。跨半通信只能走 `/dsh-plugin-sidebar-toolkit`；不要在工具里直接使用 `fetch` 访问其他插件或未声明的服务。
2. **准备图标**。用 `h('svg', {...})` 渲染内联 SVG（参考现有相机/重启图标）。不要引外部图片或第三方图标库。
3. **加文案**。在 `packages/sidebar-toolkit/client.js` 顶部的 `DICTIONARIES` 对象里，给 `zh` 和 `en` 两个块各加一条（搜索 `tools.screenshot` 就能找到现有写法）；`locale/*.json` 只有 meta 标题/描述。中英文都要加：按钮标题、必要的确认/成功/失败文案。**不要只加一种语言。**
4. **注册**。把工具对象加入 `tools` 数组：`id` 唯一，顺序即按钮顺序。工具多时注意工具条高度会随 `tools.length` 计算；如果超过侧栏空间，考虑折叠/隐藏或把相关工具合并。
5. **需要 Host 时**：在 `index.js` 的 handler 链里加 endpoint，保持 owner-only 校验；在 `client.js` 里通过 `ctx.connection.rpc.call('/dsh-plugin-sidebar-toolkit', '<endpoint>', payload, signal)` 调用，并检查 `result.ok`。新增 endpoint 要写进 `docs/DEVELOPMENT.md` 的接口契约。
6. **验证**：`node tools/verify.mjs`；本地安装 `packages/sidebar-toolkit`（DSH **插件 → 添加插件 → 本地目录**，或 CLI）；刷新窗口；点新工具，确认成功/失败/取消路径与 toast；如果改了 Host，重启 DSH。
7. **文档**：`docs/CHANGELOG.md` 加一句；`docs/STATUS.md` 若状态有变；`docs/ROADMAP.md` 若关闭了条目；工具列表更新到 `README.md`、`README.zh.md`、`packages/sidebar-toolkit/README.md`；必要时 `docs/DEVELOPMENT.md` 的插槽/RPC 章节。

### 2.4 测试清单（新工具）

- [ ] 按钮出现在工具条里，tooltip / aria-label 为当前语言。
- [ ] 点击后 spinner 出现，完成后消失；忙碌期间不能重复触发。
- [ ] 成功路径显示正确的 `{tone, text}`；取消路径不报错；失败路径显示 code/detail 而不是通用 "failed"。
- [ ] 隐藏/折叠工具条、恢复圆点仍工作；新工具不破坏原有两个工具。
- [ ] 刷新页面后可用（Client 半不需要重启）；涉及 Host 的，重启 DSH 后可用。
- [ ] `node tools/verify.mjs` 通过；没有引入 cross-package token（例如工具条包不应提 `/dsh-plugin-balance-usage`、`UsagePage`、`SidebarEntry`）。

### 2.5 容易踩的坑

- 在 client 里重复实现金额/口径计算（额度与消耗包的原则是 Host 唯一计价；工具条工具如果需要宿主机信息，走 RPC）。
- 把 `id` 起成已有工具的名字，或把 `title` 写死成中文/英文。
- 忘记在 `index.js` 注册新 endpoint，客户端只看到 `rpc-failed`。
- 工具阻塞主线程（例如长轮询）；用异步 + 取消信号，必要时在 Host 侧做超时。
- 工具写的文件放到仓库或个人数据目录之外；临时文件要清理；不要自动把截图写入磁盘（截图工具的约定如此）。

---

## 3. 如何修改额度与消耗包

代码在 `packages/balance-usage/`，分两半：

- **Host（`index.js`）**：RPC 通道 `/dsh-plugin-balance-usage`、会话日志聚合、计价、校准状态机、设置与余额历史、余额请求（`ctx.deepseekAuth`）。**所有金额和口径都在 Host**，client 只负责渲染与格式化。
- **Client（`client.js`）**：侧栏入口 + 悬停卡（`sidebar.panellist`）、完整页（`main`，key `dsh-plugin-balance-usage`）、每轮用量行（`conversation.chat.turnTail`，id `balance-usage-turn`）。

修改规则：

1. **不要改**面板 id、通道名、locale 命名空间、插槽 id，除非有迁移方案并更新文档（见 `AGENTS.md` 的不变量）。
2. **改口径/计价/归属**：只改 Host；同步更新 `docs/DEVELOPMENT.md` 的“数据来源与口径”“接口契约”和（如果涉及校准）`docs/CALIBRATION.md`；在 CHANGELOG 里写清用户可见影响。
3. **改数据文件**：遵守下一节“数据兼容规则”。新字段必须是可选的，旧文件要能读；读取失败回默认值，绝不抛错。
4. **改界面**：保持“缺失不显示 0 / 不伪造值”的原则；检查 `verify`；在浏览器里实际看窄宽度下的表格 / 环形图 / 折线；截图工具/工具条已不在这个包，不要把它们的代码或字符串带回来。
5. **新 RPC endpoint**：owner-only 校验；返回结构写进 `docs/DEVELOPMENT.md`；客户端检查 `result.ok`。
6. **验证**：`node tools/verify.mjs`；本地安装 `packages/balance-usage`；Host 改动重启 DSH，Client 改动刷新窗口；悬停卡、完整页、每轮用量行、校准、设置至少各点一遍。

---

## 4. 本机安装与测试

**开发测试优先用独立包**（套件的依赖从 GitHub tag 解析，需要网络和已推送的 tag）：

1. 在 DSH 打开 **插件 → 添加插件 → 本地目录**，选择 `packages/balance-usage` 和/或 `packages/sidebar-toolkit`。
2. 确认插件页出现对应记录并已启用；窗口刷新（Client）或重启 DSH（Host）。
3. 测试时不要把套件和独立包同时启用；如果 profile 里已有套件行，先关掉。
4. **不要**手动复制 / 编辑 `$DSH_HOME/profiles/...` 下的已安装副本；安装、切换、重启用户正在使用的 DSH 前要先问用户。实验优先用测试 profile。

CLI 等价（子命令/参数随 DSH 版本变化，`dsh plugin --help` 为准）：

```sh
dsh plugin --profile <profile> install <本地包目录>
dsh plugin --profile <profile> install "github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0"
```

安装后若没看到变化：确认装的是改动所在包、插件页已启用、Client 是否刷新、Host 是否重启；查浏览器控制台与 DSH 日志。`verify.mjs` 只查仓库静态规则，**不能代替实机安装/刷新/重启验证**。

---

## 5. 版本号与发布

三个包与根 `package.json` 始终保持同一个版本号；套件依赖的 tag 也指向同一版本。发布 = 一个 git 提交 + 一个 tag `vX.Y.Z`。用户手动安装新 tag，不存在自动更新。

版本号建议：

- **Patch**：文档、测试、小修复，不改契约/数据格式。
- **Minor**：新功能、新工具、口径修正（用户能感知的行为变化）。
- **Major**：重命名通道/命名空间/面板 id/行 id、数据格式不兼容、套件与独立包的安装方式变化。先想清楚迁移。

发布前先写 CHANGELOG，再执行脚本——`release.mjs` 不会替你改 `CHANGELOG.md`、README 里的 tag 示例或 PDF：

1. 在 `docs/CHANGELOG.md` 顶部新增带日期和版本的条目；更新 `README.md` / `README.zh.md` / 包 README 中固定写死的 tag 示例（如 `#v1.0.0`）；更新 `docs/STATUS.md` 和 `docs/ROADMAP.md` 中受影响的状态；必要时重新生成 PDF（`tools/md2html.mjs` 生成 HTML，再用你的打印流程导出 PDF；PDF 二进制不在普通提交里手改）。
2. 运行 `node tools/verify.mjs`，通过。
3. 首次发布（已完成，见 `docs/PUBLISHING.md`）；以后只有在迁移/改名仓库时才需要 `node tools/configure-github.mjs <owner>/<repo>` 更新坐标和 manifest 的 `repository` 元数据。
4. 运行 `node tools/release.mjs <version>`。它会：把根与三个包的版本改为 `<version>`；把套件依赖重新指向 `#v<version>`；执行 `verify.mjs --strict`（占位符或任何失败都会中止）；执行 `git add -A`、`git commit -m "release v<version>"`、`git tag v<version>`。**它不推送，也不改文档。** `--no-git` 可只改版本不提交。
   - 如果 strict verify 失败：脚本不会提交，但**版本号改动已经落盘**——修好或 `git checkout -- .` 后再来；不要带着失败继续。
5. 检查 `git show --stat v<version>` 与 `git status`；确认 CHANGELOG、README tag 示例都在同一个提交里。
6. **只有在用户明确同意后**才推送：`git push origin HEAD && git push origin v<version>`（仓库必须先存在并有 remote）。不要 force-push，不要移动已推送的 tag。
7. 用户端更新：安装新的 tag（`github:GLSYCOSMIC/dsh-plugin-suite#v<version>`），用新版本替换套件记录，不要与独立包同时启用。数据自动保留；工具条折叠/隐藏偏好在新旧键之间不迁移（只在 0.x→1.0.0 发生过一次键变更）。

---

## 6. 回滚

**代码回滚**

- 小问题：`git revert <提交>`（或新提交修复），重新发一个 patch 版本；不要改写已发布历史。
- 大回退：`git checkout v<旧版本> -- .` 后提交/发布新 tag（不要移动已推送的 tag）。用户端则直接重新安装旧 tag（套件或独立包，保持互斥）。
- 0.x 与 1.0.0 之间：旧的本地链接插件是 legacy，不要与新包混用；1.0.0 的数据目录和文件未变，`settings.json`/`calibration.json`/`balance-history.json` 可继续读取。工具条 localStorage 键不同，偏好会重置。
- 切换套件 ↔ 独立包时，先禁用/移除一侧，再启用另一侧，避免重复 Loader 行；不要直接手改 profile。

**数据回滚**

- 改动前先备份：`powershell -File tools/export-personal.ps1 -OutDir <dir>`（只复制，不删除；详见 `MIGRATION.md`）。数据文件存在 `$DSH_HOME/plugin-data/balance-usage/`。
- 恢复时先关闭 DSH，把备份中的 `dsh-home/plugin-data/balance-usage/` 复制回对应位置，再启动。
- 单个文件损坏时：`calibration.json` 视为未校准；`settings.json` 回默认阈值 50；`balance-history.json` 视为空。不要为了“修好”而删除整个数据目录（会丢校准、阈值和历史）。
- 重启相关文件：`restart-marker.json` 会在下次加载被消费；残留的 helper/log 可以在 DSH 未运行时安全清理，但排查前先读日志。

**localStorage 回滚**：在浏览器开发者工具里删除 `sidebar-toolkit:toolbar:collapsed` / `sidebar-toolkit:toolbar:hidden` 即恢复默认（展开、显示）。

---

## 7. 数据兼容规则

- 数据目录固定为 `$DSH_HOME/plugin-data/balance-usage/`；不要为省事把工具条数据挪走（重启 marker/log 的兼容性依赖此路径）。
- 文件形状带 `version`（`settings.json`、`calibration.json`、`balance-history.json`）。**只能做加法**：新增可选字段要有默认值，读取时忽略未知字段；不要改变已有字段语义。
- 读取一律容错：缺失 / 损坏 / 形状不对 → 默认状态，绝不抛错导致页面或 RPC 失效。写入用“临时文件 + rename”的原子替换（Host 现有实现如此），不要在文件里写一半。
- 不在数据文件或仓库里存 API key、登录凭据、账号标识；余额请求经 `ctx.deepseekAuth`，不落盘、不写日志。
- 改数据格式时：同时改读写两端，保留旧格式读取；在 `docs/DEVELOPMENT.md` 和 CHANGELOG 写清新形状；考虑让用户先备份（`MIGRATION.md`）。
- localStorage：键名也是兼容面。改名要更新文档/CHANGELOG，能迁移就读旧键一次；当前工具条键只有两个，已在 `AGENTS.md` 登记。

---

## 8. 排障

### 8.1 插件页装不上 / 不显示

| 现象 | 先查 |
|---|---|
| 从 GitHub 安装失败 | 是否推送了 `v<tag>`？套件依赖是否指向 `GLSYCOSMIC/dsh-plugin-suite` 且 tag 存在？网络能否访问 GitHub？ |
| 本地装 `packages/suite` 失败 | 套件依赖从 GitHub tag 解析；网络不通、tag 未推送或版本不匹配都会失败。开发请装独立包。 |
| 装上了但页面/工具条没出现 | 插件页对应行是否启用？Client 改动后刷新窗口了吗？Host 改动后重启 DSH 了吗？是否同时启用了套件和独立包（重复行/冲突）？ |
| 版本兼容错误 | DSH 是否在 `^0.3.0-rc.1`（0.3.x）内？升级/降级 DSH 后按新版本重新安装对应 tag。 |
| 不要这样修 | 不要直接改 `$DSH_HOME/profiles/...` 的已安装副本；用插件页或 `dsh plugin` 重新安装，或换测试 profile。 |

### 8.2 重启没有生效

先看 `$DSH_HOME/plugin-data/balance-usage/restart-helper.log`，正常应有 `start exe=…`、`killed remaining=0`、`restarted`。同时检查：

- 是否是 Windows；是否所有 `DeepSeek Harness.exe` 被执行环境允许终止。
- `$DSH_NODE_EXECUTABLE` 是否指向可执行文件，或进程路径是否能解析到 `DeepSeek Harness.exe`；日志里的 `start exe=` 是否为空/错误。
- 是否被 WMI `Win32_Process.Create` 权限、杀软或组策略拦截（helper 由 WMI 启动，而不是 Host 的子进程）。
- 成功提示只在下次加载时出现：`restart-marker.json` 必须小于 3 分钟、早于当前进程启动时间、且 pid 不同；marker 无论结果都会被消费。若刚重启后没看到提示，不要反复点重启；先查日志。
- 重启会中断运行中的任务，这是设计行为；不要绕过确认框做自动重启。
- 残留的 marker/helper 在 DSH 未运行时可以安全清理；排查前先保存日志。

### 8.3 截图失败

- 原生截图需要 Windows + PowerShell 5.1（`-STA`）。`native-capture.ps1` 在 `packages/sidebar-toolkit/`；如果 `capture-start` 返回 `native-unavailable`（脚本缺失、PowerShell 不可用等），客户端会回退到应用内框选。
- 控件/遮罩参数问题看浏览器控制台（原生不可用原因会打印出来）和失败 toast 的 code/detail；常见 code：`native-unavailable`、`native-failed`、`capture-failed`、`capture-status-failed`、`capture-not-found`、`timeout`。
- 一次原生抓取最长 5 分钟（Host 上限），客户端每 500 ms 轮询；临时结果 JSON / 脚本在系统临时目录，应被清理。
- 不自动写文件：复制走剪贴板，保存走 SaveFileDialog；用户取消不算错误。
- 杀软 / 执行策略可能拦截 PowerShell 的 WinForms 抓屏；不要为此关闭用户的安全设置而不说明。

### 8.4 工具条不见了

- 先确认工具条包已安装并启用、窗口已刷新。
- 可能是隐藏偏好：`localStorage` 里 `sidebar-toolkit:toolbar:hidden` 为 `'1'`。侧栏锚点应有一个 12px 恢复圆点，点它恢复；或在 DevTools Console 执行 `localStorage.removeItem('sidebar-toolkit:toolbar:hidden')` 后刷新。折叠只是变成 20px 把手，点把手展开（`sidebar-toolkit:toolbar:collapsed`）。
- 从 0.x 升级后如果工具条“状态不对”：旧键 `balance-usage:toolbar:*` 不再读取，新键默认展开、显示；如残留旧键可手动清理，但新键才是当前生效的。
- 如果工具条完全没渲染：检查是否装的是旧版本、是否同时启用了套件与独立包、Client 是否加载了你改的文件。

### 8.5 额度/校准数据异常

- 先看文件是否存在/是否合法 JSON：`$DSH_HOME/plugin-data/balance-usage/settings.json`、`calibration.json`、`balance-history.json`。形如 `{ version, thresholdCny }`、版本 1 的 calibration、`{ version, entries: [...] }`；详见 `DEVELOPMENT.md` §3.8。
- 读取失败 / 损坏是“视为默认”，不是崩溃：校准显示未校准、阈值回 50、历史为空。修复数据文件前先备份。
- 校准 `topped-up` / `insufficient` 是正常分支：充值/赠送或区间太小都不会校准；用“重设基准”重新开始。
- 页面上的金额永远是估算；不要为对齐账单改展示值——用校准系数，且不要改 `calibration.json` 的系数绕过 clamp。

### 8.6 `verify.mjs` 失败

- `syntax`：Node 语法检查失败；看报出的文件。
- `json`：某 `.json` 不合法。
- `missing package` / 包名或依赖不符：检查 `packages/*/package.json` 是否仍满足契约（github 依赖、`path:/packages/<dir>`、`#v<tag>`）。
- 跨包残留：按报错 token 清理（balance 包不能出现工具条/套件/截图/重启标识；工具条包不能出现额度页面标识）。
- `personal/secret pattern`：从仓库移除个人路径、用户名、旧本地插件 id、本地 view 包名或疑似 API key；**不要**把字符串拆开绕过检查。
- `placeholder`（只有 `--strict` 失败）：先运行 `configure-github.mjs`，或确认你不在发布流程中。

### 8.7 插件安装报 `ERR_PNPM_UNEXPECTED_STORE`

- 插件安装走 pnpm。这个错误表示 profile 的 `node_modules/.modules.yaml` 记录的 `storeDir` 和当前 pnpm store 不一致（常见于迁移过 pnpm store，例如把 store 改到 `D:\dsh-data\pnpm-store`，但 profile 还是旧 C 盘路径）。
- 先备份 `.modules.yaml`，再把其中的 `storeDir` 改成 `pnpm config get store-dir` 的返回值加 `/v11`（本机是 `D:\dsh-data\pnpm-store\v11`）；或在 profile 目录执行一次 `pnpm install`。**不要直接删 `node_modules`**，也不要在安装中途改它。
- 改完重试安装。本机 2026-12-15 做过的修复：`D:\dsh-data\backups\20261215-pnpm-store-metadata\.modules.yaml` 是旧文件备份。

---

## 9. 新会话如何接手（HANDOFF）

用户可以把 [`HANDOFF.md`](HANDOFF.md) 的代码块直接粘贴给新会话。新会话按以下顺序接手：

1. 读 `AGENTS.md` → `docs/STATUS.md` → `docs/ROADMAP.md` → 本文 → `docs/DEVELOPMENT.md`。
2. 在仓库根目录看 `git status` / `git log` / `git tag`，运行 `node tools/verify.mjs`；不要覆盖未提交改动，先搞清哪些是用户的。
3. 从 `ROADMAP.md` 的 Now/Next 选一项，或按用户的新需求做；不确定就问。
4. 实现后按第 4、6 节测试和文档规则收尾；需要发版时按第 5 节；**推送和切换用户正在使用的 profile 必须得到用户明确同意**。
5. 更新 `STATUS.md` / `ROADMAP.md` / `CHANGELOG.md`，让下一个会话能接上。

如果换了电脑：仓库来自 GitHub（或备份），个人数据见 [`MIGRATION.md`](MIGRATION.md)；凭据需要重新登录/输入。先读 `HANDOFF.md` 的“换电脑去哪里找”。
