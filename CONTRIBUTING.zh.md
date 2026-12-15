# 为 dsh-plugin-suite 做贡献

[English](CONTRIBUTING.md)

感谢愿意花时间参与。本仓库是一个包含三个 DeepSeek Harness（DSH）插件包的 monorepo；欢迎用中文或英文提 issue 和 pull request。

开始前请先读：

1. [AGENTS.md](AGENTS.md) — 契约、不变量、命令与验证清单。
2. [docs/STATUS.md](docs/STATUS.md) — 当前状态与已知缺口。
3. [docs/ROADMAP.md](docs/ROADMAP.md) — 只是想法，**不是承诺**。
4. [docs/MAINTAINING.md](docs/MAINTAINING.md) — 如何加工具条工具、测试、发版、回滚。

## 报告问题与提建议

- 在 GitHub 提 issue，写清 DSH 版本、操作系统、受影响的包、复现步骤、期望与实际结果，以及不含敏感信息的日志或截图。
- **不要**放入 API 密钥、账号标识、个人路径、会话日志或其他隐私数据。截图请先裁剪或模糊处理。
- 安全漏洞请按 [SECURITY.md](SECURITY.md) 私下报告，**不要**公开提 issue。
- 功能建议在被接受之前只是建议。先看看路线图，并在 issue 里说明使用场景。

## 本地开发

- 环境要求：DSH `^0.3.0-rc.1`（`0.3.x` 线）；原生截图与一键重启需要 Windows；Node.js 只用于仓库脚本。
- 在 DSH 打开 **插件 → 添加插件 → 本地目录**，选择 `packages/balance-usage` 和 / 或 `packages/sidebar-toolkit`。
- 开发测试请用独立包。`packages/suite` 从 GitHub tag 解析两个依赖，是给最终用户安装用的。
- 不要同时启用套件和独立包——它们会为同一批插件插入重复的 Loader 行。
- 没有构建步骤。改包目录里的文件就是改 DSH 加载的代码；Client 改动刷新窗口，Host 改动重启 DSH。
- 仓库校验需要 Node.js；插件运行时不需要。

## Pull request

1. 保持改动聚焦，说明改了什么、为什么改。
2. 遵守 [AGENTS.md](AGENTS.md) 的不变量。没有迁移方案时，不要改 Host 通道、locale 命名空间、面板 id、插槽 id、Loader 行 id 或工具条 `localStorage` 键。
3. 运行：

   ```sh
   node tools/verify.mjs
   # 改到发布元数据时再跑：
   node tools/verify.mjs --strict
   ```

4. 在 DSH 里测试改动的包：Host 改动需要重启，Client 改动需要刷新窗口；手动检查受影响的界面和错误路径。
5. 在同一个 pull request 里更新文档：用户可见的改动写入 `docs/CHANGELOG.md`；状态变化更新 `docs/STATUS.md` 和 `docs/ROADMAP.md`；更新 `README.md`、`README.zh.md` 和相关包 README。新增界面文案要同时加入 `zh` 与 `en` 两个词典。
6. 不要提交 `node_modules`、日志、个人数据、密钥或含隐私信息的截图。
7. 在 pull request 里说明你测试了什么。界面改动只有在 DSH 中实际检查过才算完成。

只改文档或修小问题也欢迎；文档改动同样请运行 `node tools/verify.mjs`。

## 发版与 tag

- 发版是手动的。维护者按 [docs/MAINTAINING.md](docs/MAINTAINING.md)：先更新 CHANGELOG 和 tag 示例，再运行 `node tools/release.mjs <版本>`，并且只有在维护者同意后才推送。
- 贡献者不要推送 tag、创建 release、移动已发布的 tag，也不要发布 npm 包。
- 用户升级时安装新 tag 并替换现有记录；没有自动更新。

## 许可

提交贡献即表示你同意按本仓库的 MIT 许可证（见 [LICENSE](LICENSE)）授权你的贡献。
