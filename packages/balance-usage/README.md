# dsh-plugin-balance-usage

The **Balance & usage** dashboard package of the DSH plugin suite (v1.0.0). It is one of the three packages in this repository; the sidebar toolbar, screenshot, and restart live in [`dsh-plugin-sidebar-toolkit`](../sidebar-toolkit/README.md).

## What it does

Adds one left-sidebar entry (`dsh-plugin-balance-usage`) plus the full page behind it:

- Hover card: today's 24 hourly spend bars, today's total, cache-hit rate, estimated cost.
- Page: platform wallet balances (read with the API key you saved in DSH), local token spend from DSH session logs, today/week/month five-metric table, cache donut and cache savings, 14-day trend, per-model and per-session breakdowns, balance history and threshold alerts, reconciliation calibration, CSV export and click-to-copy exact numbers.
- Every completed reply gets a turn usage line with per-turn cost and subagent attribution (`tokensSelf` / `tokensDelegated`, `spawned`, `delegatedFrom`, `overflow`).

Costs are **estimates** from DeepSeek's published API prices, not a bill. Only this computer's session logs are counted; Chinese public holidays are not modeled. The calibration coefficient absorbs systematic differences but leaves the numbers estimates.

## Install

- As part of the suite: `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0` (installs both packages).
- Standalone:
  `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage`
- Local development: DSH **Plugins → Add plugin → local directory** → `packages/balance-usage`.

See the [root README](../../README.md) for requirements, the full install/update story, and why the suite and standalone packages must not be enabled together.

## Contract

| Item | Value |
|---|---|
| Package | `dsh-plugin-balance-usage` |
| Host RPC channel | `/dsh-plugin-balance-usage` (owner-only) |
| Client locale namespace | `balance.usage` |
| Sidebar panel id | `dsh-plugin-balance-usage` |
| Loader row id (standalone) | `dsh-plugin-balance-usage:usage` |
| DSH engine | `^0.3.0-rc.1` |
| Windows-only parts | none |

## Data files

All under `$DSH_HOME/plugin-data/balance-usage/`:

| File | Shape (versioned) | Notes |
|---|---|---|
| `settings.json` | `{ version, thresholdCny }` | Low-balance alert threshold, default 50 CNY; written atomically |
| `calibration.json` | baseline + calibration, version 1 | Reconciliation state; unreadable/corrupt is treated as uncalibrated |
| `balance-history.json` | `{ version, entries: [{ date, currency, balance, at }] }` | One CNY snapshot per local day, 30 days kept |

`restart-marker.json`, `restart-helper.ps1`, and `restart-helper.log` also live in this directory, but they are owned by the sidebar toolkit (kept here for continuity across the 1.0.0 split). Do not delete the directory if you want to keep calibration, history, and thresholds.

The balance area works only when DSH has a saved API key; usage statistics and the page still work without one. Session logs are read through `ctx.sessionQuery`; nothing except the Platform balance request leaves the machine.

## Docs

- [Repository README](../../README.md) / [中文](../../README.zh.md)
- [Architecture and counting rules](../../docs/DEVELOPMENT.md)
- [Calibration design](../../docs/CALIBRATION.md)
- [Maintainer handbook](../../docs/MAINTAINING.md)
- [Status](../../docs/STATUS.md) · [Changelog](../../docs/CHANGELOG.md)

## License

MIT. See [LICENSE](../../LICENSE).
