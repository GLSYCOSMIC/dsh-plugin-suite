# 个人数据与迁移 · MIGRATION

| 项 | 说明 |
|---|---|
| 适用版本 | 1.0.0（2026-12-15） |
| 范围 | 本机个人数据在哪里、哪些不在插件仓库里、怎样备份与换电脑 |
| 原则 | 仓库只放代码和文档；个人数据由用户控制，不自动同步、不自动删除 |

这份文档解决两个问题：**（1）换电脑 / 重装 DSH 时，除了插件还需要带什么；（2）怎么在不碰仓库的前提下备份这些个人文件。** 插件本身的数据兼容规则见 [`MAINTAINING.md`](MAINTAINING.md) 第 7 节。

---

## 1. 不在插件仓库里的东西（本机位置）

下表中的路径以当前机器为例；`$DSH_HOME` 缺省是 `~/.dsh`（Windows 上是用户目录下的 `.dsh`），本机当前通过环境变量指向它，如安装时改过位置以实际为准。**这些内容都不在本仓库中，也不在套件安装包里。**

| 项目 | 本机位置 | 说明 | 是否由 export 脚本导出 |
|---|---|---|---|
| 插件仓库本身 | 当前工作区下的 `dsh-plugin-balance-usage/` 目录 | 代码与文档的 source of truth；已发布到 https://github.com/GLSYCOSMIC/dsh-plugin-suite（main + v1.0.0） | 否（用 git / 文件夹备份，或从 GitHub 克隆） |
| 旧本地链接插件（legacy） | `$DSH_HOME/profiles/desktop/created-plugins/<本地插件目录>/` | 0.x 时期通过本地链接安装的旧包副本；**不是源码，不要手改**；1.0.0 起由新套件 / 独立包取代 | 仅 `-IncludeLegacyPlugin` 时 |
| 额度与消耗插件数据 | `$DSH_HOME/plugin-data/balance-usage/settings.json`、`calibration.json`、`balance-history.json` | 告警阈值、对账基准/系数、每日余额历史 | 是（整个 `balance-usage` 目录） |
| 重启辅助文件 | `$DSH_HOME/plugin-data/balance-usage/restart-marker.json`、`restart-helper.ps1`、`restart-helper.log` | 归侧栏工具条包所有；含本机可执行文件路径和重启握手/日志。换机时不必带，下次重启会重新生成 | 是（随目录复制） |
| 记忆文件 | `$DSH_HOME/memory.md` | 长期记忆 / 偏好 | 是 |
| 技能 | `$DSH_HOME/skills/<screenplay\|code-plan-review\|long-term-memory>/SKILL.md` | 个人技能，**不属于**本插件套件 | 是（整个 `skills` 目录） |
| 工作区运维脚本 | 当前工作区（仓库的上一级）的 `tools/`：`disk-check.ps1`、`disk-check-state.json`、`dsh-data-migrate.ps1/.cmd`、`dsh-data-rollback.ps1/.cmd` 等 | 运维脚本与状态文件，**不属于**本插件仓库或套件 | 是（整个工作区 `tools/` 目录） |
| DSH 会话与附件 | 本机在 `D:\dsh-data\` 的 `sessions` 与 `attachments`（迁移前数据可能仍在 `$DSH_HOME` 的 `sessions.pre-migration-*` / `attachments.pre-migration-*` 备份目录）；实际位置以 DSH 的数据目录设置为准 | 这是 **DSH 的数据**，不是插件数据。额度与消耗面板统计的本地消耗、逐轮行和会话归属都来自会话日志；换机想保留历史统计，必须迁移会话目录 | 否（用 DSH 的数据迁移/备份流程） |
| 凭据 | DSH 的凭据存储（例如 `$DSH_HOME/.credentials.yaml`，以实际版本/安装为准） | DeepSeek API key / 登录、飞书授权等。**永远不在仓库里**，export 脚本也不复制；新机器必须重新登录 / 输入 | 否（且不应导出） |
| 定时任务 | DSH 的自动化 / 计划任务配置（或 Windows 任务计划程序中的相关条目） | 具体定义由用户在 DSH 里创建；不在仓库里 | 否（换机后重建） |
| 官方插件 | 各自 profile 里的安装记录（`terminal`、`session-search`、`timeline`、`inspector`、`voice-input`、`session-auto-resume`、`feishu`） | 不属于本仓库 / 套件；需要在新机器按需重新安装 / 启用 | 否 |
| 工作区其他个人文件 | 当前工作区下的截图、笔记、导出的 zip 等 | 与插件无关，自行备份 | 否 |

> 说明：`$DSH_HOME/skills` 下的三个技能与 `workspace/tools` 下的运维脚本是**个人配置**，不是插件的一部分；本仓库不包含、套件也不安装它们。把它们与插件数据放在同一个备份目录只是为了方便。

---

## 2. 备份：手动或 export 脚本

**推荐先关闭 DSH 再备份**（至少不要在备份时触发校准/重启）。数据文件本身是原子写入的，但运行中的会话日志和历史快照可能正在变化；关闭 DSH 能得到一致快照。

### 方式 A：手动复制

按第 1 节的表，用文件管理器 / PowerShell 复制到你的备份目录：

```powershell
# 关闭 DSH 后执行；路径以本机实际为准
$dst = '<你的备份目录>'
Copy-Item -Recurse "$env:DSH_HOME\plugin-data\balance-usage" "$dst\plugin-data\balance-usage"
Copy-Item "$env:DSH_HOME\memory.md" "$dst\memory.md"
Copy-Item -Recurse "$env:DSH_HOME\skills" "$dst\skills"
Copy-Item -Recurse "<工作区>\tools" "$dst\workspace\tools"
```

### 方式 B：运行导出脚本

```powershell
# 在仓库根目录（当前工作区下的 dsh-plugin-balance-usage/）
powershell -File tools/export-personal.ps1 -OutDir <备份目录>

# 也把旧的本地链接插件目录一起导出（可选；通常不需要）
powershell -File tools/export-personal.ps1 -OutDir <备份目录> -IncludeLegacyPlugin
```

脚本行为（见 `tools/export-personal.ps1`）：

- 在 `-OutDir` 下创建 `dsh-personal-<yyyyMMdd-HHmmss>/`，把以下内容**复制**进去：`dsh-home/plugin-data/balance-usage`、`dsh-home/memory.md`、`dsh-home/skills`、`workspace/tools`；加 `-IncludeLegacyPlugin` 时再复制 `dsh-home/profiles/desktop/created-plugins`。
- 同时写入 `README.txt`，记录复制了哪些源路径以及恢复指引。
- **只复制，不删除、不修改源文件；不联网、不同步、不加密。** 备份目录由你保管和清理。
- 不包含：DSH 会话 / 附件、凭据、定时任务、官方插件、插件仓库本身、工作区其他个人文件。
- `-DshHome <路径>` 可用于 `$DSH_HOME` 不在默认位置或环境变量不可用时；脚本缺省按 `$DSH_HOME` / `~/.dsh` 查找。

脚本计算“工作区”为仓库目录的上一级，因此可以直接从仓库根目录运行。导出后的目录结构大致是：

```text
dsh-personal-<时间戳>/
  README.txt
  dsh-home/
    plugin-data/balance-usage/{settings.json, calibration.json, balance-history.json, restart-*}
    memory.md
    skills/...
    profiles/desktop/created-plugins/...    # 仅 -IncludeLegacyPlugin
  workspace/tools/{disk-check.ps1, dsh-data-migrate.ps1, ...}
```

---

## 3. 换到新电脑 / 重装 DSH

按顺序做，避免新旧组件同时启用：

1. **先装 DSH 本身**并登录。版本需满足 `^0.3.0-rc.1`（0.3.x 线）。重新输入 DeepSeek API key / 登录，飞书等第三方授权也重新授权——**凭据不从旧机器复制**。
2. **获取插件仓库**：从 GitHub 克隆（仓库创建并推送后），或复制仓库文件夹备份。运行 `node tools/verify.mjs` 确认代码完整。
3. **安装插件**（二选一，不要同时）：在 DSH **插件 → 添加插件**粘贴 `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`（套件）；或本地目录安装 `packages/balance-usage` / `packages/sidebar-toolkit`（开发用）。装完刷新窗口 / 重启 DSH。
4. **恢复个人数据**（在 DSH 关闭时做）：把备份的 `dsh-home/plugin-data/balance-usage/` 复制到新机器的 `$DSH_HOME/plugin-data/` 下；需要的话把 `memory.md`、`skills/` 复制到 `$DSH_HOME`，把 `workspace/tools/` 复制到新工作区的 `tools/`。重启相关三个文件（`restart-marker.json`/`restart-helper.ps1`/`restart-helper.log`）可以不复制或复制后忽略，它们会在下次重启时重新生成。
5. **迁移 DSH 会话数据**：如果要保留历史消耗、逐轮行和会话归属，用 DSH 自己的数据目录迁移流程（工作区 `tools/dsh-data-migrate.ps1` 属于运维脚本，按它的说明操作），或手动复制 `D:\dsh-data\sessions` / `attachments` 到新机器的对应数据目录。**没有会话日志时，消耗数字从零开始，但旧余额历史还在**；此时旧的校准基准可能不再与本地估算匹配，建议在新机器上“重设基准”后重新校准。
6. **重建 DSH 之外的个人配置**：定时任务、官方插件（`terminal` 等）、其他工作区工具，按需在新机器安装 / 启用。它们都不在套件里。
7. **验证**：打开额度与消耗面板和工具条，确认余额读取正常（需要重新保存的 key）、工具条截图 / 重启在新机器上可用（Windows + PowerShell 5.1）、旧数据可读。工具条的折叠/隐藏偏好不会跨机器继承（存在浏览器 `localStorage`）。
8. **处理旧机器上的旧本地链接插件**：确认新套件工作后，在旧 profile 里关闭/移除旧插件，避免以后同时启用；不要直接编辑 profile 目录的已安装副本。

**最小迁移集**（只想保住额度面板的数据）：仓库（或套件安装规格）+ `$DSH_HOME/plugin-data/balance-usage/`。**要保住消耗历史**：再加 DSH 会话目录。**要保住个人技能/记忆/运维脚本**：加 `skills/`、`memory.md`、工作区 `tools/`。**凭据永远重新输入。**

---

## 4. 旧本地链接插件（legacy）的处理

- 0.x 时期插件以本地链接方式安装在 `$DSH_HOME/profiles/desktop/created-plugins/<本地插件目录>/`。那里是**安装副本**，不是源码仓库；可能停留在旧版本。
- 1.0.0 起，面板与工具条拆成 `dsh-plugin-balance-usage` / `dsh-plugin-sidebar-toolkit` / `dsh-plugin-suite`。数据目录没有变（`$DSH_HOME/plugin-data/balance-usage/`），所以阈值、校准和历史可以直接沿用。
- 切换顺序（由用户执行）：先在 DSH 插件页关闭 / 移除旧的本地链接插件 → 安装套件（或两个独立包）→ 刷新 / 重启 → 检查面板和工具条 → 确认无误后再考虑归档或删除旧目录。**旧插件和新套件 / 独立包不能同时启用。**
- 不要把这个旧目录当源码修改；任何需要的改动都进本仓库，再重新安装。`export-personal.ps1` 默认不复制它，只有 `-IncludeLegacyPlugin` 才复制，通常不必备份。

---

## 5. 安全与隐私提醒

- 仓库和套件不包含 API key、账号标识、登录凭据、遥测或后台链接；唯一的对外请求是余额接口（使用你本机保存的 key）。
- 导出的备份目录可能包含余额、消耗、记忆与技能等个人信息：自己保管，不要提交到 git 仓库或上传到公共位置。仓库的 `.gitignore` 不管理这个目录，因为它本来就在仓库之外。
- 不要把 `$DSH_HOME/.credentials.yaml` 或类似的凭据文件复制进仓库/备份说明；换机时重新登录。
- 截图内容属于个人数据：工具不自动落盘，只有你主动保存时才写出 PNG。

---

## 6. 快速检查清单

- [ ] 插件仓库的 Git 远程 / 备份已确认（若还没推 GitHub，先备份整个仓库目录）。
- [ ] `powershell -File tools/export-personal.ps1 -OutDir <dir>` 已运行并检查了 `README.txt`。
- [ ] DSH 会话 / 附件是否要带走？若需要，走 DSH 数据迁移流程。
- [ ] 凭据清单：DeepSeek API key / 登录、飞书授权——新机器重新输入。
- [ ] 定时任务、官方插件、技能是否要在新机器重建 / 启用。
- [ ] 新机器安装 DSH + 套件（或独立包）后，检查面板、工具条、重启、截图。
