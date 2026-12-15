# dsh-plugin-sidebar-toolkit

The **Sidebar toolkit** package of the DSH plugin suite (v1.0.0). It provides the collapsible sidebar toolbar, its tool registry, and the built-in tools. Before 1.0.0 this lived inside `dsh-plugin-balance-usage`; it now has its own package, Host channel, and locale namespace.

## What it does

A small toolbar anchored in the sidebar footer above Settings, on every page:

- Collapsible with a collapse handle and hideable; hiding leaves a restore dot at the anchor. The collapsed/hidden state is stored in `localStorage` under the keys `sidebar-toolkit:toolbar:collapsed` and `sidebar-toolkit:toolbar:hidden` (`'1'`/`'0'`). The old 0.x keys (`balance-usage:toolbar:*`) are not read, so existing prefs reset once.
- The toolbar maps a **tool registry** array. Each entry is `{ id, icon, title, onClick }`; the toolbar renders one button per entry, runs `onClick` with a spinner, and turns its result into a toast. New tools are added by adding a tool and one registry entry — see [docs/MAINTAINING.md](../../docs/MAINTAINING.md).

### Built-in tools

**Screenshot**

- Windows PowerShell 5.1 `-STA` WinForms overlay over the whole virtual desktop (`SystemInformation.VirtualScreen`, all monitors including negative origins), with region selection and icon buttons for save/download, confirm/copy, and cancel.
- Copy goes to the clipboard (`Clipboard.SetImage`); save opens a SaveFileDialog and writes a PNG. There is **no automatic file write**.
- If PowerShell or the native capture is unavailable, the action falls back to an in-app region selector (`capture-screen` preview path).
- Temporary result/script files are cleaned up. Capture sessions are capped at five minutes and polled by the client; failures report a code/detail toast.
- The overlay script is [`native-capture.ps1`](native-capture.ps1) in this package. Native screenshot is **Windows-only**.

**Restart DSH**

- Clicking asks for confirmation; **running tasks are interrupted**.
- The Host writes `restart-marker.json`, generates `restart-helper.ps1`, and launches it detached through WMI `Win32_Process.Create` (so the helper is not tied to the Host process). The helper waits briefly, terminates every `DeepSeek Harness.exe` process, then starts the executable again.
- On the next page load the toolbar calls `restart-status`, which consumes the marker and reports success only if the marker is fresh, predates the current Host process, and came from another pid. The toast reads `已重启成功` (English: `Restarted successfully`).
- The helper logs `start exe=…`, `stop failed: …`, `killed remaining=…`, and `restarted` to `restart-helper.log` in the data directory.
- Restart is **Windows-only**.

## Install

- As part of the suite: `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0` (installs both packages).
- Standalone:
  `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit`
- Local development: DSH **Plugins → Add plugin → local directory** → `packages/sidebar-toolkit`.

See the [root README](../../README.md) for requirements and the install/update rules. The suite and standalone bundles must not be enabled together.

## Contract

| Item | Value |
|---|---|
| Package | `dsh-plugin-sidebar-toolkit` |
| Host RPC channel | `/dsh-plugin-sidebar-toolkit` (owner-only) |
| Client locale namespace | `sidebar.toolkit` |
| Sidebar slot | `sidebar.footer.action` (id `sidebar-toolkit`, order 20) |
| Loader row id (standalone) | `dsh-plugin-sidebar-toolkit` |
| DSH engine | `^0.3.0-rc.1` |
| Windows-only parts | native screenshot, one-click restart |

## Data files

The restart marker/helper/log intentionally stay under `$DSH_HOME/plugin-data/balance-usage/` for continuity with 0.x, even though this package owns them:

| File | Purpose |
|---|---|
| `restart-marker.json` | `{ at, pid }` written before the helper is launched; consumed by `restart-status` |
| `restart-helper.ps1` | Generated PowerShell helper that kills and relaunches DSH |
| `restart-helper.log` | Helper log lines for troubleshooting |

Screenshot temp files go to the OS temp directory and are cleaned up. Nothing is uploaded.

## How to add a tool

Read [docs/MAINTAINING.md](../../docs/MAINTAINING.md#2-如何新增一个工具条工具) for the step-by-step recipe: add the tool implementation and object `{ id, icon, title, onClick }`, register it in the toolkit's tools array, add both Chinese and English strings, test, and update CHANGELOG/STATUS/READMEs. Keep tool `id`s unique.

The [root README](../../README.md), [AGENTS.md](../../AGENTS.md), and [docs/DEVELOPMENT.md](../../docs/DEVELOPMENT.md) cover the rest. Status snapshot: [docs/STATUS.md](../../docs/STATUS.md).

## License

MIT. See [LICENSE](../../LICENSE).
