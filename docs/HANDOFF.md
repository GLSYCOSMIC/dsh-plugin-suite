# 接手提示 · HANDOFF

给一个**全新会话**用。把下面代码块整段粘贴给它即可；它会自己读文件、查状态、接着做。仓库路径写的是“当前工作区下的 `dsh-plugin-balance-usage/`”，换电脑后如果工作区不同，把第一句里的路径换成实际仓库路径（不要写进其他文档）。

```text
请接手维护我的 DeepSeek Harness 插件套件。仓库在当前工作区的 `dsh-plugin-balance-usage/` 目录，是一个 monorepo，包含三个包：
- packages/balance-usage → dsh-plugin-balance-usage（额度与消耗面板）
- packages/sidebar-toolkit → dsh-plugin-sidebar-toolkit（侧栏工具条、截图、重启）
- packages/suite → dsh-plugin-suite（一次安装两个包的元 bundle）

开始前请按顺序读：AGENTS.md → docs/STATUS.md → docs/ROADMAP.md → docs/MAINTAINING.md → docs/DEVELOPMENT.md；需要时再读 docs/CALIBRATION.md、docs/MIGRATION.md、docs/CHANGELOG.md 和各包 README。

然后：
1. 在仓库根目录运行 `git status`、`git log --oneline -10`、`git tag`，并运行 `node tools/verify.mjs`；先弄清现状，不要覆盖我未提交的改动。
2. 从 docs/ROADMAP.md 的 Now/Next 选一项，或按我接下来的新需求做；不确定时先问我，不要猜。
3. 遵守 AGENTS.md 的不变量：不重命名 Host 通道、locale 命名空间、侧栏面板 id、Loader 行 id、工具条 localStorage 键（除非有迁移方案）；不编辑我 profile 里的已安装副本或 $DSH_HOME 下的文件；不把 skills、官方插件、运维脚本加进仓库；不把个人路径、密钥、个人数据写进仓库。
4. 新增工具条工具前先读 docs/MAINTAINING.md 第 2 节；测试用本地目录安装 packages/balance-usage 和 packages/sidebar-toolkit，suite 与独立包不要同时启用。改动完成后运行 `node tools/verify.mjs`，并按 MAINTAINING 更新 docs/CHANGELOG.md、docs/STATUS.md、docs/ROADMAP.md 和相应 README。
5. 需要发版时，先写 CHANGELOG 和更新 tag 示例，再运行 `node tools/release.mjs <version>`（它改版本、严格校验、git commit 并打标签）；不要 push、不要 force-push、不要移动已发布 tag，除非我明确同意。不要切换我当前正在使用的 profile、不要重启我的 DSH，除非我明确同意。
6. 当前已知缺口（以 docs/STATUS.md 为准）：仓库已发布到 https://github.com/GLSYCOSMIC/dsh-plugin-suite（main + v1.0.0 已推送），但**从 GitHub 的端到端安装**、**用户界面点击确认**（额度页/工具条/截图/重启）尚未验证；我目前仍可能用两个独立包的本地目录安装。不要把未验证的事写成已完成。
7. 不要手改 docs/dsh-plugin-balance-usage-docs.pdf（它是生成物）；不要提交个人数据或密钥。
```

---

## 为什么这样写

- **先读后做**：`AGENTS.md` 是契约与不变量，`STATUS.md` 是事实快照，`ROADMAP.md` 是未承诺的候选，`MAINTAINING.md` 是操作步骤，`DEVELOPMENT.md` 是架构与口径。这样新会话不需要旧对话上下文。
- **先查状态**：git 状态、tag、`verify.mjs` 能立刻暴露“仓库现在到哪一步了”。
- **权限边界写清楚**：推送远程、切换正在使用的 profile、重启 DSH 都需要用户明确同意；这是为了避免一次误操作影响正在使用的环境。
- **允许不确定**：从 ROADMAP 取项前先看 STATUS 和用户需求；不确定就问。

## 新会话的预期流程

1. 读上述文件，运行 `git status` / `git log` / `git tag` / `node tools/verify.mjs`。
2. 复述它理解的当前状态与将要做的第一步（尤其当 STATUS 的“待办”和用户新需求不一致时）。
3. 实施 + 按 `MAINTAINING.md` 验证 + 更新文档。
4. 需要发版时：先更新 CHANGELOG / README tag 示例 / STATUS / ROADMAP，再 `node tools/release.mjs <version>`；推送前征求用户同意。

---

## 换电脑去哪里找

| 要找什么 | 在哪里 |
|---|---|
| 插件仓库 | GitHub 仓库（创建并推送后）或旧电脑的文件夹备份。新机器先装 DSH，再克隆 / 还原仓库并读 `AGENTS.md`。 |
| 当前状态与路线 | 仓库内 `docs/STATUS.md`、`docs/ROADMAP.md`。 |
| 个人插件数据（阈值、校准、余额历史） | `$DSH_HOME/plugin-data/balance-usage/`；备份方式与恢复步骤见 [`MIGRATION.md`](MIGRATION.md)。 |
| 重启文件 | 同上目录的 `restart-marker.json` / `restart-helper.ps1` / `restart-helper.log`；换机可不带，下次重启重新生成。 |
| 记忆 / 技能 / 工作区运维脚本 | `$DSH_HOME/memory.md`、`$DSH_HOME/skills/`、工作区 `tools/`；都不在插件仓库里，见 MIGRATION。 |
| DSH 会话与附件 | 本机 `D:\dsh-data\sessions` / `attachments`（以 DSH 数据目录设置为准）；这是 DSH 数据，不是插件数据；要保留历史消耗需用 DSH 的迁移流程。 |
| 凭据（DeepSeek API key / 登录、飞书授权等） | 不在仓库、不在导出包里；新机器重新登录 / 输入。 |
| 定时任务 / 官方插件 | 不在套件里；新机器在 DSH / Windows 里重建。 |

安装新机器：装 DSH（0.3.x，满足 `^0.3.0-rc.1`）→ 安装套件 tag `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`（或本地独立包）→ 恢复 `$DSH_HOME/plugin-data/balance-usage/` 等个人数据 → 重新输入凭据 → 检查面板与工具条。套件与独立包只能启用一边。
