# DeepSeek Harness plugin suite — Balance & usage + Sidebar toolkit

[中文说明](README.zh.md)

A monorepo of three [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugins:

- **Balance & usage** (`dsh-plugin-balance-usage`) — the dashboard: platform balances, local token spend, trends, turn-level costs with subagent attribution, and calibration.
- **Sidebar toolkit** (`dsh-plugin-sidebar-toolkit`) — a collapsible sidebar toolbar with native multi-monitor screenshots and one-click DSH restart, built around a tool registry so more small tools can be added later.
- **Suite** (`dsh-plugin-suite`) — a meta bundle that installs both with a single plugin entry.

> **Repository:** [GLSYCOSMIC/dsh-plugin-suite](https://github.com/GLSYCOSMIC/dsh-plugin-suite) · Latest release: [`v1.0.0`](https://github.com/GLSYCOSMIC/dsh-plugin-suite/releases/tag/v1.0.0)

## What's inside

### Balance & usage dashboard

One left-sidebar entry:

- **Hover** it for today's token spend as 24 hourly bars, today's total, the cache-hit rate, and the estimated cost.
- **Click** it for a full page with your DeepSeek Platform wallet balances and this computer's spend today, this week, and this month — a five-metric vertical table, compact numbers with exact/scientific hover, today-vs-yesterday-same-time arrows, a dependency-free cache donut, per-model and per-session splits, and a 14-day trend line.
- The balance card adds a 7-day spend/balance chart, days left at the recent pace, today's share of the balance, top-model shares (four plus **Other**), and an editable low-balance threshold. A low CNY balance marks the total and puts a red dot on the sidebar entry.
- Every completed reply also carries a small **turn usage line** (`Turn 138.2k tok · ¥0.21 (incl. subagents 112.4k)`); hover it for the session and subagent columns, each with input, output, cache-read, and cache-write buckets and their costs.
- A turn that delegated a subagent ends with `⟳`, and a later turn carrying that background usage says which source turn it came from. The local table exports CSV with a UTF-8 BOM and copies any exact number with a click.
- The page's **Calibrate** control reconciles the estimate against the real balance change and applies the resulting coefficient; the badge always says the calibrated numbers are still estimates.

### Sidebar toolkit

A compact toolbar sits in the sidebar footer above Settings on every page (before 1.0.0 it lived in the balance package; it now has its own package, channel, and locale namespace):

- It is collapsible (a 20px collapse handle) and hideable; hiding leaves a 12px restore dot at the anchor. Collapsed/hidden state persists in `localStorage` under `sidebar-toolkit:toolbar:collapsed` and `sidebar-toolkit:toolbar:hidden`.
- **Screenshot** — Windows PowerShell 5.1 `-STA` WinForms overlay over the whole virtual desktop (all monitors, including negative origins), with region selection and icon buttons for save/download, confirm/copy, and cancel. It writes to the clipboard or to a PNG chosen in a save dialog; there is no automatic file write, and temporary files are cleaned up. If PowerShell/native capture is unavailable, it falls back to an in-app region selector. The overlay script is `native-capture.ps1` inside the toolkit package.
- **Restart DSH** — asks for confirmation, then the Host writes a marker and launches (through WMI `Win32_Process.Create`) a PowerShell helper that terminates every `DeepSeek Harness.exe` process and relaunches the app. On the next load the toolbar consumes the marker and shows `已重启成功` (English: `Restarted successfully`). **Running tasks are interrupted.** The helper, marker, and log live in the same data directory as before (see below).
- The toolbar hosts a **tool registry**: new tools are added by adding a tool module/object and one registry entry, not by rewriting the toolbar. See [docs/MAINTAINING.md](docs/MAINTAINING.md).

### Suite

`dsh-plugin-suite` has no UI of its own (`index.js` is `export {};`). Its `cordis.patch.yml` inserts Loader rows for the other two packages, and its `dependencies` pin both packages to a GitHub tag + `/packages/<dir>` path. Installing the suite from one spec is the intended end-user path.

## Packages

| Package | Directory | What it does | Install spec |
|---|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | Balance & usage dashboard only (no toolbar) | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage` |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | Sidebar toolbar, screenshot, restart, tool registry | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit` |
| `dsh-plugin-suite` | `packages/suite` | Meta bundle that installs both packages | `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0` |

Install **either** the suite **or** the standalone packages — never both at once. The suite and the standalone bundles insert different Loader rows for the same plugins, which results in duplicate plugin rows. If you switch from standalone packages to the suite, turn off/remove the standalone packages first (or the reverse).

## Requirements

- DeepSeek Harness `0.3.0-rc.1` or later within the `0.3` line (`engines.dsh` is `^0.3.0-rc.1`). Checked against DSH `0.3.0-rc.1` on Windows.
- A saved DeepSeek API key, for the balance area only. Usage statistics work without it.
- **Windows** for the native screenshot and one-click restart. Everything else (the dashboard, data aggregation, the in-app screenshot fallback) is cross-platform; the dashboard and toolbar are rendered by both DSH Desktop and Web. The restart helper and the native capture overlay use Windows PowerShell 5.1, and restart has no non-Windows implementation.
- Node.js is only needed for the repository's `tools/*.mjs` scripts, not at plugin runtime.

## Install

### A. From GitHub

1. In DSH open **Plugins → Add plugin** and paste:

   ```text
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0
   ```

   That installs the suite (both packages). To install only one package standalone, paste:

   ```text
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage
   github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit
   ```

   CLI equivalent (flags change between DSH releases; check `dsh plugin --help`):

   ```sh
   dsh plugin --profile <profile> install "github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0"
   ```

2. Confirm the plugin rows in **Plugins**, then reload the window (`Ctrl+R` / `Cmd+R`). If a Host half was already loaded, restart DSH.

Maintainers: the repository coordinates are already configured. Release steps are in [docs/MAINTAINING.md](docs/MAINTAINING.md); the original setup checklist is kept in [docs/PUBLISHING.md](docs/PUBLISHING.md).

### B. Local development

In DSH open **Plugins → Add plugin → local directory** and select `packages/balance-usage` and/or `packages/sidebar-toolkit`. For development, install the standalone packages: `packages/suite` resolves its two packages from the GitHub tag and is intended for end-user installation.

Local installs use the same package directories that the packages ship with, so edits followed by a reload/restart test exactly the code you are editing. After install, the rows appear in **Plugins**; reload the window after Client changes and restart DSH after Host changes.

## Updating manually

There is no auto-update. To update:

- Install a newer tag with the same form, e.g. `github:GLSYCOSMIC/dsh-plugin-suite#v1.1.0`.
- **Replace** the existing suite entry with the new tag; do not enable the suite alongside the two standalone packages.
- Existing data under `$DSH_HOME/plugin-data/balance-usage/` is kept across updates. Toolbar collapsed/hidden prefs do not carry over from 0.x: the `localStorage` keys changed from `balance-usage:toolbar:*` to `sidebar-toolkit:toolbar:*`, so the toolbar starts expanded/visible once.
- To roll back, install the previous tag again. See [docs/MAINTAINING.md](docs/MAINTAINING.md#6-回滚).

## Data, privacy, and what is NOT included

| Data | Source | Leaves the machine? |
|---|---|---|
| Wallet balance | `GET https://api.deepseek.com/user/balance` with the API key **you** saved in DSH | Yes — that one request, with your key |
| Token spend | This computer's DSH session logs (read through the Host's `sessionQuery`) | No |
| Screenshot | Captured locally; goes to your clipboard or a PNG you choose | No |
| Restart | Local process control on your machine | No |

The plugins ship **no API key, no account identifier, no telemetry, and no dashboard link**. Each user sees their own balance because the request uses the key saved in their own DSH. Nothing is uploaded anywhere else.

Files these plugins own (all under `$DSH_HOME/plugin-data/balance-usage/`; `$DSH_HOME` defaults to `~/.dsh`):

| File | Written by | Purpose |
|---|---|---|
| `settings.json` | balance package | Low-balance threshold `{ version, thresholdCny }`, default 50 |
| `calibration.json` | balance package | Reconciliation baseline + coefficient |
| `balance-history.json` | balance package | One CNY balance snapshot per local day, kept for 30 days |
| `restart-marker.json` | toolkit | Handshake so the next load can confirm the restart |
| `restart-helper.ps1` | toolkit | The generated PowerShell helper that kills and relaunches DSH |
| `restart-helper.log` | toolkit helper | `start exe=…`, `killed remaining=…`, `restarted` lines for troubleshooting |

Screenshot temp files go to the operating-system temp directory and are cleaned up; the screenshot itself is only written where you choose in the save dialog.

**Not included in this repository or suite:** API keys/logins (DSH stores them; you enter them yourself), skills (`screenplay`, `code-plan-review`, `long-term-memory`), the seven official plugins (`terminal`, `session-search`, `timeline`, `inspector`, `voice-input`, `session-auto-resume`, `feishu`), ops scripts (`disk-check`, `dsh-data-migrate`), and your personal settings/memory/sessions. For backing up personal files, see [docs/MIGRATION.md](docs/MIGRATION.md).

## How spend is counted

- Only committed `assistant/message` usage reported by the model is counted; input, output, cache-read, and cache-write tokens are summed.
- `input` is the uncached prompt bucket. The sidebar hover's cache-hit rate is `cacheRead / (input + cacheRead)`; the local-spend donut defines miss as `input + cacheWrite`, so its center is `cacheRead / (cacheRead + input + cacheWrite)`. A zero denominator shows `—`.
- Inherited prefix events of forked sessions are skipped, so a fork is not counted twice.
- Persisted Session logs are immutable: the Host parses each one once and only re-reads a Session that is still live.
- Today, week, and month boundaries follow the browser's local timezone.
- The table's share column is metric ÷ today's total; the CSV exports all three period shares. "Yesterday" is yesterday 00:00 through the same local clock time, with its own hourly buckets; a zero yesterday value shows `—` rather than an infinite change.
- Cache savings are `cacheRead × (inputMiss − inputHit) × peakFactor / 1e6` from the existing price table and peak rule, aggregated per event. The calibration coefficient is not applied to this counterfactual.
- The turn line reads the exact completed-turn usage published by the Chat data and asks the Host for that Session's per-turn costs, priced with the same function and peak/off-peak windows as the page.
- Child sessions are discovered through `parentSession` and their messages are attributed by time to the parent turn whose window contains them. The last turn absorbs later child messages and is marked `overflow`; `tokensSelf` / `tokensDelegated` split every row. The page totals still count each log once.
- Each Turn row also carries `spawned` (a child's first `turn/start` fell in that parent Turn) and `delegatedFrom` entries keyed by that source Turn, with the delegated tokens and cost that landed in the row.
- The turn line keys the Host row by the completed-turn data's own turn (the log base), then falls back to order alignment. If the turn RPC fails or descendants exist but no row matches, the line keeps its own-session number and marks `*`; hovering explains that subagent data is unavailable.
- The page's per-session table nests child sessions under their parent with indentation and a **Subagent** tag; the parent row shows the parent-plus-descendants subtotal. If the parent has no usage in the selected period, the child stays a top-level row instead of being hidden.

## Estimated cost

Costs are estimates from DeepSeek's published API prices, in CNY per million tokens, for `deepseek-flash` (including the legacy `deepseek-v4-flash` names) and `deepseek-v4-pro`. Weekday hours 09:00–12:00 and 14:00–18:00 Beijing time are full price; every other hour is half price. Chinese public holidays are not modeled, and a model without a listed price contributes tokens but no cost.

Treat the cost column as a comparison aid, not as a bill. The authoritative number is on the Platform billing page.

## Calibration (reconciliation)

There is no price endpoint and one balance reading cannot reveal usage, so calibration uses **two readings**:

1. The first **Calibrate** click stores a baseline: the selected wallet balance and the local cumulative raw estimate.
2. After more usage, a second click computes `coefficient = (baseline balance − current balance) / (current estimated spend − baseline estimated spend)` and clamps it to `[0.25, 4]`. The Host multiplies every amount by that coefficient; the client never multiplies amounts itself.

If the balance grew (top-up or grant), or either change is too small, the result is not calibrated and the page explains why. Use **Reset baseline** to clear the baseline and coefficient. Calibrated values remain estimates, not an official bill: the coefficient absorbs price, peak-hour, holiday, and cache-pricing deviations, but cannot separate other devices, grants, or missing session logs.

The state is stored atomically at `$DSH_HOME/plugin-data/balance-usage/calibration.json`; any read failure is treated as uncalibrated. Design details: [docs/CALIBRATION.md](docs/CALIBRATION.md).

## Failure behavior

| Situation | What you see |
|---|---|
| No saved API key | The balance area says a key is needed; usage still renders |
| Key rejected | The rejection is reported and the stored credential is not reused |
| Network or Platform error | A retry action; usage is unaffected |
| Unreadable Session logs | Skipped, and the page reports how many were not counted |
| Turn usage unavailable | The turn line renders nothing; cost-only unavailability keeps the exact token count without a fabricated zero |
| Subagent usage after the parent turn ended | Attributed to the last parent turn and marked in the details; the total is still exact |
| Child session has no parent row in the selected period | Shown as a top-level row with the Subagent tag |
| Turn row cannot be matched / subagent read failed | Own-session number stays, with a `*` and an unavailable note in the details |
| Empty period / zero yesterday | Table cells and the comparison arrows show `—`; the donut draws nothing instead of a misleading full circle |
| Balance increased during calibration | Reported as a top-up; nothing is calibrated until you reset the baseline |
| Calibration file unreadable | Treated as uncalibrated; all amounts stay raw and the page still works |
| PowerShell/native capture unavailable | Screenshot falls back to the in-app region selector |
| Screenshot capture or save error | An error toast shows the failure code/detail |
| Restart helper fails to relaunch | The app may stay open, or close without relaunching; check `restart-helper.log` (`start exe=…`, `stop failed: …`, `killed remaining=…`). The RPC only reports failures before the helper is launched |
| Toolbar hidden | A restore dot remains at the sidebar anchor; click it or clear the `sidebar-toolkit:toolbar:hidden` key |

## Repo layout

```text
AGENTS.md                         agent/maintainer entry point (English)
README.md / README.zh.md          this file
LICENSE                           MIT
packages/
  balance-usage/                  dsh-plugin-balance-usage
  sidebar-toolkit/                dsh-plugin-sidebar-toolkit
  suite/                          dsh-plugin-suite
tools/
  verify.mjs                      syntax / JSON / package contract / leakage / secret checks
  configure-github.mjs            fill GitHub coordinates and repository metadata
  release.mjs                     bump versions + suite dep tags, verify, commit, tag
  export-personal.ps1             user-run personal-data backup (copies only)
  md2html.mjs                     Markdown -> printable HTML for the docs PDF
docs/
  STATUS.md ROADMAP.md MAINTAINING.md MIGRATION.md HANDOFF.md
  DEVELOPMENT.md CALIBRATION.md CHANGELOG.md
  dsh-plugin-balance-usage-docs.pdf   generated docs PDF (may lag the markdown)
```

## Docs

| Document | Language | Contents |
|---|---|---|
| [AGENTS.md](AGENTS.md) | English | First read for agents: reading order, contracts, invariants, commands, verification, gaps |
| [docs/STATUS.md](docs/STATUS.md) | Chinese | Dated snapshot: complete / pending / known issues / next steps |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Chinese | Now / Next / Later / Parked ideas (not committed) |
| [docs/MAINTAINING.md](docs/MAINTAINING.md) | Chinese | Handbook: add a toolbar tool, change balance, release, test, roll back, troubleshoot |
| [docs/MIGRATION.md](docs/MIGRATION.md) | Chinese | Personal data, backups, moving to a new computer |
| [docs/HANDOFF.md](docs/HANDOFF.md) | Chinese | Paste-ready takeover prompt for a new session |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Chinese | Architecture, data rules, RPC contracts, frontend slots, ADRs |
| [docs/CALIBRATION.md](docs/CALIBRATION.md) | Chinese | Reconciliation calibration design |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | English | Release history |
| [docs/RELEASE_NOTES_v1.0.0.md](docs/RELEASE_NOTES_v1.0.0.md) | English / 中文 | Bilingual 1.0.0 release notes |
| [SECURITY.md](SECURITY.md) | English | Data flow, credential isolation, vulnerability reporting |
| [CONTRIBUTING.md](CONTRIBUTING.md) | English | Contribution guide: issues, PRs, tests, docs, release boundaries |
| [docs/PUBLISHING.md](docs/PUBLISHING.md) | Chinese | First-time GitHub publishing checklist |
| [packages/balance-usage/README.md](packages/balance-usage/README.md) | English | Balance package details |
| [packages/sidebar-toolkit/README.md](packages/sidebar-toolkit/README.md) | English | Toolkit package, tools, registry |
| [packages/suite/README.md](packages/suite/README.md) | English | Suite bundle and its limitations |

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) ([中文](CONTRIBUTING.zh.md)) first. For security reports, follow [SECURITY.md](SECURITY.md); do not use a public issue.

## License

MIT. See [LICENSE](LICENSE).
