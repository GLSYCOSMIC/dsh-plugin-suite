# dsh-plugin-suite v1.0.0

**English**

First public release of the DeepSeek Harness (DSH) plugin suite: a monorepo with two functional plugins and a meta bundle.

- **Balance & usage** (`dsh-plugin-balance-usage`) — dashboard for platform balances, local token spend, trends, per-turn costs with subagent attribution, and calibration.
- **Sidebar toolkit** (`dsh-plugin-sidebar-toolkit`) — collapsible sidebar toolbar with native multi-monitor screenshot and one-click DSH restart, built around a tool registry.
- **Suite** (`dsh-plugin-suite`) — meta bundle that installs both from one entry.

**Install (DSH 0.3.x):** In DSH open **Plugins → Add plugin** and paste:

```text
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0
```

Standalone packages (do not enable both the suite and standalone packages at the same time):

```text
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit
```

**Docs:** [README](https://github.com/GLSYCOSMIC/dsh-plugin-suite#readme) · [中文说明](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/README.zh.md) · [docs PDF (attached)](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/docs/dsh-plugin-balance-usage-docs.pdf) · [SECURITY](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/SECURITY.md)

**Known limitations / verification:** Native screenshot and one-click restart are Windows-only. Updates are manual. End-to-end installation from GitHub and full interactive UI verification are still in progress; see [STATUS](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/main/docs/STATUS.md). The only outbound request is `GET https://api.deepseek.com/user/balance` using each user's own saved API key; the repository contains no credentials.

**中文**

DeepSeek Harness（DSH）插件套件的首个公开发布：一个 monorepo，包含两个功能插件和一个元包。

- **额度与消耗**（`dsh-plugin-balance-usage`）：平台余额、本机 token 消耗、趋势、含子代理归属的逐轮费用、对账校准。
- **侧栏工具条**（`dsh-plugin-sidebar-toolkit`）：可折叠侧栏工具条，带原生多屏截图与一键重启 DSH，工具注册表可扩展。
- **套件**（`dsh-plugin-suite`）：一条记录同时安装两个包。

**安装（DSH 0.3.x）：** 在 DSH 打开 **插件 → 添加插件**，粘贴：

```text
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0
```

独立包（套件与独立包不要同时启用）：

```text
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit
```

**文档：** [README](https://github.com/GLSYCOSMIC/dsh-plugin-suite#readme) · [中文说明](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/README.zh.md) · [docs PDF（附件）](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/docs/dsh-plugin-balance-usage-docs.pdf) · [SECURITY](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/v1.0.0/SECURITY.md)

**已知限制 / 验证状态：** 原生截图与一键重启仅 Windows 可用；更新为手动安装新 tag。从 GitHub 安装的端到端验证与完整界面交互验证仍在进行，见 [STATUS](https://github.com/GLSYCOSMIC/dsh-plugin-suite/blob/main/docs/STATUS.md)。唯一外发请求是使用每个用户自己保存的 API key 请求 `GET https://api.deepseek.com/user/balance`；仓库不含任何凭据。
