# 首次发布到 GitHub

这份清单记录首次发布过程；**2026-12-15 已完成**：仓库 https://github.com/GLSYCOSMIC/dsh-plugin-suite（Public）已创建，`main` 与 `v1.0.0` 已推送。下面的步骤保留作为首次发布的历史清单/重建参考；后续发版请按 [MAINTAINING.md](MAINTAINING.md)。

## 0. 先检查现状

在仓库根目录执行：

```sh
git status
git log --oneline -3
git tag
node tools/verify.mjs
```

首次发布前 `--strict` 会因占位符失败（符合预期）；当前仓库已配置并推送，`verify --strict` 应通过。若仓库已经推送过，跳到第 6 节，不要移动已发布的 tag。

## 1. 让用户在 GitHub 网页创建空仓库

1. 登录 github.com，右上角 **+** → **New repository**。
2. Repository name：推荐 `dsh-plugin-balance-usage`（也可用 `dsh-plugin-suite`）。
3. Description：`DeepSeek Harness plugin suite: balance & usage dashboard + sidebar toolkit (native screenshot, one-click restart).`
4. 选 **Public**。
5. **不要勾选** Add a README、Add .gitignore、Choose a license——本地都已经有了，勾选会在远端产生首个提交，和本地历史冲突。
6. 点击 **Create repository**，记下 `owner/repo`。

## 2. 填入真实仓库坐标

```sh
node tools/configure-github.mjs <owner>/<repo>
```

它会把 `GLSYCOSMIC/dsh-plugin-suite` 替换进套件依赖、README、AGENTS 和 docs，并给根与三个包的 `package.json` 添加 `repository` 元数据。此脚本已在临时副本验证：替换后 `node tools/verify.mjs --strict` 通过。

## 3. 同步“占位/仓库未创建”的文案

- `README.md` / `README.zh.md` 顶部的 Placeholder status / 占位状态提示：改为“仓库已创建”，去掉“尚未创建/未验证”的措辞；安装示例换成真实 `owner/repo`。
- `docs/STATUS.md` 的 GitHub 待办与“已知缺口”改状态。
- `docs/CHANGELOG.md` 的 1.0.0 条目中“not created yet / unverified”一句按实际改写（或发一个新版本条目，遵循 MAINTAINING 的发布流程）。
- `AGENTS.md` 的 Known gaps 同步。

## 4. 提交并把 tag 指到最终提交（仅在尚未推送时）

```sh
git add -A
git commit --amend --no-edit
git tag -f v1.0.0
```

如果之前已经推过任何内容，**不要** amend 或移动已推送的 tag；改为新提交 + 新 tag（见 `MAINTAINING.md` 的发版流程）。

作者身份：建议提交作者用 GitHub 用户名和 noreply 邮箱（`<用户名>@users.noreply.github.com`）。如果当前作者是临时占位：

```sh
git config user.name "<名字>"
git config user.email "<GitHub 提供的 noreply 邮箱>"
git commit --amend --reset-author --no-edit
git tag -f v1.0.0
```

## 5. 添加远程并推送（需要用户明确同意）

```sh
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
git push origin v1.0.0
```

推送时 Git Credential Manager 可能弹出浏览器让用户登录 GitHub；用户应在场。推送前再确认一次 `git status` 干净、tag 指向正确的提交。

## 6. 网页上的收尾（让项目看起来专业）

- **About**（仓库右侧）：填写描述；Topics 例如 `deepseek-harness`、`dsh-plugin`、`plugin`、`deepseek`、`usage`、`balance`、`screenshot`、`windows`。
- **Releases** → Draft a new release → 选 tag `v1.0.0` → 标题与说明（可复制 `docs/CHANGELOG.md` 的 1.0.0 段）→ 可把 `docs/dsh-plugin-balance-usage-docs.pdf` 作为附件。
- 可选：把 1–2 张界面截图放到 README 顶部（额度页、侧栏工具条）。截图需用户用自己的界面抓取，避免包含个人信息。
- `SECURITY.md` 已在仓库根目录；README 的文档表里也有链接。

## 7. 发布后验证

在另一个 profile 或另一台机器：DSH → 插件 → 添加插件 → 输入 `github:<owner>/<repo>#v1.0.0`，确认两个插件都被加载、额度页与工具条正常。再按“手动更新”验证安装新 tag 替换旧记录。把结果写进 `docs/STATUS.md`。

> 套件（`dsh-plugin-suite`）和两个独立包（`dsh-plugin-balance-usage`、`dsh-plugin-sidebar-toolkit`）**不要同时启用**。
