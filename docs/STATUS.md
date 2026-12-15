# 状态快照 · STATUS

| 项 | 值（2026-12-15） |
|---|---|
| 版本 | `1.0.0`（根 `package.json` 与三个包同版本） |
| 目标运行时 | DSH `^0.3.0-rc.1`；当前环境 DSH `0.3.0-rc.1` / Windows |
| 分发 | **仅 GitHub**（未发布 npm）；仓库 [GLSYCOSMIC/dsh-plugin-suite](https://github.com/GLSYCOSMIC/dsh-plugin-suite)（Public） |
| GitHub 远程 | `origin` = `https://github.com/GLSYCOSMIC/dsh-plugin-suite.git`；`main` 与 `v1.0.0` 已推送 |
| 本地 git | 分支 `main`；最新提交、tag 见 `git log` / `git tag` |
| 套件依赖 | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/...`（占位符已替换） |
| 本机 profile | 桌面 profile 启用**两个独立包**（本地目录 link）；旧的本地 link 包禁用但保留；**尚未**切到 GitHub 套件 |
| 校验 | `node tools/verify.mjs` 通过；`--strict` 也通过（不再有占位符） |
| 文档 | 中英文 README、AGENTS、STATUS/ROADMAP/MAINTAINING/MIGRATION/HANDOFF/PUBLISHING、DEVELOPMENT、CALIBRATION、CHANGELOG、CONTRIBUTING×2、RELEASE_NOTES_v1.0.0、SECURITY、三个包 README、1.0.0 PDF 已写入/更新 |

> **读快照时先做**：在仓库根目录运行 `node tools/verify.mjs`，并看 `git status` / `git log --oneline -10` / `git tag`。若之后已有新提交或推送，以 git 和实际运行结果为准，并更新本页。

---

## 1. 已完成

- **monorepo 拆分**：`packages/balance-usage`（`dsh-plugin-balance-usage`）、`packages/sidebar-toolkit`（`dsh-plugin-sidebar-toolkit`）、`packages/suite`（`dsh-plugin-suite`）；根目录旧 0.x 文件已删除。
- **代码数据**：余额包 Host 1505 行 / Client 2405 行；工具条包 Host 577 行 / Client 757 行（随维护会变）。
- **GitHub 发布**：用户创建 Public 空仓库；已运行 `configure-github.mjs GLSYCOSMIC/dsh-plugin-suite`，套件依赖、README、AGENTS、docs 和 manifest 的仓库坐标已更新；`main` + `v1.0.0` 已推送。
- **发布增强（2026-12-15）**：仓库 Topics 已设置；已创建 GitHub Release [`v1.0.0`](https://github.com/GLSYCOSMIC/dsh-plugin-suite/releases/tag/v1.0.0)（中英双文说明）并上传 1.0.0 文档 PDF；新增双语 `CONTRIBUTING.md` / `CONTRIBUTING.zh.md` 与 `docs/RELEASE_NOTES_v1.0.0.md`。
- **双语说明**：`README.md`（English）与 `README.zh.md`（中文）已改为公开安装说明（`github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`、独立包路径、手动更新、套件/独立包互斥、隐私数据表）；三个包 README 同步。
- **文档**：`AGENTS.md`、`SECURITY.md`、`docs/PUBLISHING.md`、`docs/STATUS.md`、`docs/ROADMAP.md`、`docs/MAINTAINING.md`、`docs/MIGRATION.md`、`docs/HANDOFF.md`、`docs/DEVELOPMENT.md`、`docs/CHANGELOG.md` 已同步为发布状态；`docs/dsh-plugin-balance-usage-docs.pdf` 已按 1.0.0 文档重新生成。
- **本机验证**：
  - 用 DSH 插件管理器把两个独立包以本地目录安装进桌面 profile，两次均 `application: applied`；`cordis_inspect` 确认 `sidebar.footer.action` 占用者 `sidebar-toolkit`、`sidebar.panellist` 含 `dsh-plugin-balance-usage`，Host Config 条目存在。
  - 临时套件副本验证过元包 patch 能插入并加载两个插件；验证后已移除，恢复两个独立包启用。
  - 修复本机 pnpm store 迁移遗留问题：桌面 profile 的 `.modules.yaml` 的 `storeDir` 指向 `D:\dsh-data\pnpm-store\v11`（旧文件备份在 `D:\dsh-data\backups\20261215-pnpm-store-metadata\`）。
  - 临时副本中验证过 `configure-github.mjs`、`release.mjs`、`export-personal.ps1`（导出脚本修复过目录嵌套问题，仅复制、不删除）。
- **离线包**：`dist/`（和 `Downloads/dsh-handoff-2026-12-15/`）有插件 zip、源码包、含 `.git` 的备份包、PDF 报告、`SHA256SUMS.txt`、`INSTALL.md`；`dist`/Downloads 是额外副本，不属于 Git 仓库。

## 2. 还没验证 / 待办

| 优先级 | 项 | 状态 / 说明 |
|---|---|---|
| P1 | **用户实机点击确认** | 用户 2026-12-15 目视检查界面后反馈“看起来正确”；额度入口/页面数据加载、每轮用量、校对/设置、余额历史、工具条截图（复制/保存/取消）与重启确认及「已重启成功」提示的逐项验收仍未完成。自动化只确认到安装、slot、Host 条目。 |
| P1 | **从 GitHub 端到端安装套件** | 尚未在干净/测试 profile 实际运行 `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`；需要确认依赖解析、两个插件加载、更新到新 tag 的行为。 |
| P2 | 把当前 profile 切到 GitHub 套件 | 可选。现在用的是两个独立包；切换前先禁用/移除独立包，不要同时启用；数据自动保留。需用户确认。 |
| P2 | README 顶部界面截图 | 待用户提供 1–2 张截图（额度与消耗页 + 侧栏工具条/每轮用量，不含个人信息）后加入 `docs/screenshots/` 和两份 README。 |
| P2 | 更完整的发布自动化 | 暂未做；按需再加。 |

## 3. 已知限制

- 原生截图与一键重启**仅 Windows**；非 Windows 截图回退到应用内框选，重启无实现。
- 更新**手动**：安装新 tag 替换旧记录；无自动更新。
- **套件与两个独立包不能同时启用**（重复 Loader 行）。
- 费用是估算，非官方账单；节假日未建模；只统计本机会话。
- GitHub 端到端安装路径与逐项界面交互仍待实机验证（用户已目视确认界面外观）。
- `docs/dsh-plugin-balance-usage-docs.pdf` 是生成物；改文档后需重生成，不要手改二进制。

## 4. 数据位置（不在仓库里）

- `$DSH_HOME/plugin-data/balance-usage/settings.json`：余额告警阈值
- `$DSH_HOME/plugin-data/balance-usage/calibration.json`：对账基准/系数
- `$DSH_HOME/plugin-data/balance-usage/balance-history.json`：每日 CNY 余额快照（30 天）
- `$DSH_HOME/plugin-data/balance-usage/restart-marker.json`、`restart-helper.ps1`、`restart-helper.log`：重启辅助文件（归工具条包所有，但留在原目录）
- 凭据（DeepSeek API key、登录态）由 DSH 管理，不在仓库；每个用户使用自己的 key。

## 5. 下一步（按顺序）

1. **用户实机确认**：打开额度与消耗页、悬停入口、每轮用量；工具条截图/重启；发现异常记录复现步骤。
2. **GitHub 安装验证**（可在测试 profile 或新会话）：安装 `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`，确认两个插件加载；如需升级，用新 tag 替换旧记录。
3. 视需要把当前 profile 从两个独立包切到套件（先禁用独立包，切换后重启/刷新；数据保留）。
4. 发布美化剩余：README 顶部界面截图；不做自动更新、不发 npm。
5. 以后新增小工具：按 `docs/MAINTAINING.md` 修改工具条包，更新 CHANGELOG/STATUS/README，`node tools/release.mjs <新版本>`，推送新 tag。

## 6. 相关文档

- [AGENTS.md](../AGENTS.md) — 维护入口、不变量、命令、验证清单
- [ROADMAP.md](ROADMAP.md) — Now / Next / Later / Parked（未承诺）
- [MAINTAINING.md](MAINTAINING.md) — 加工具、改包、发布、回滚、排障
- [DEVELOPMENT.md](DEVELOPMENT.md) — 架构、口径、RPC、插槽、ADR
- [MIGRATION.md](MIGRATION.md) — 个人数据与换机
- [HANDOFF.md](HANDOFF.md) — 新会话接手提示
- [PUBLISHING.md](PUBLISHING.md) — 首次发布记录/清单
- [CHANGELOG.md](CHANGELOG.md) — 变更记录
- [CONTRIBUTING.zh.md](../CONTRIBUTING.zh.md) — 贡献指南（[English](../CONTRIBUTING.md)）
- [RELEASE_NOTES_v1.0.0.md](RELEASE_NOTES_v1.0.0.md) — 1.0.0 中英双文发布说明
- [SECURITY.md](../SECURITY.md) — 数据流、凭据隔离、漏洞报告
