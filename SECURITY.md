# Security and data flow

## Supported versions

Only the latest released tag receives fixes (currently `v1.0.0`). This is a small volunteer project provided under the MIT license, without a security audit or warranty.

## What leaves your computer

The suite makes exactly one kind of outbound request, and only when the balance area is opened or refreshed:

- `GET https://api.deepseek.com/user/balance` — the official DeepSeek Platform balance endpoint.

That request is authorized with an API key you saved in your own DeepSeek Harness installation. The Host half asks DSH's `deepseekAuth` service for authorization (`accepts: ['api-key']`, `billing: 'api-key'`); DSH supplies the request headers. The plugin never reads, stores, logs, or transmits the key itself.

There is no other network code in the suite: no telemetry, analytics, callbacks, or upload endpoints. Screenshots and restart use only local processes, the clipboard, and local files. Local session logs are read on this machine to compute usage and are never uploaded.

## What is stored locally

- `$DSH_HOME/plugin-data/balance-usage/settings.json` — low-balance threshold
- `calibration.json` — reconciliation baseline and coefficient
- `balance-history.json` — up to 30 days of daily CNY balance history
- `restart-marker.json`, `restart-helper.ps1`, `restart-helper.log` — restart handshake and diagnostics
- `localStorage`: `sidebar-toolkit:toolbar:collapsed`, `sidebar-toolkit:toolbar:hidden`
- Temporary screenshot files, removed after use.

## What the repository does not contain

No API keys, account identifiers, credentials, personal paths, session logs, or telemetry endpoints. `tools/verify.mjs` rejects common secret patterns before every release.

## Your responsibilities

- Keep your DSH home (`~/.dsh`), profile directory, and API keys private; do not share or commit them.
- All usage numbers and calibrated costs are estimates computed locally; they are not an official bill.

## Reporting a vulnerability

Once the repository is public, use GitHub's private vulnerability reporting (Security tab → Report a vulnerability). Please do not post exploit details in a public issue. Before publication, tell the maintainer directly.
