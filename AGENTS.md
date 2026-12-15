# AGENTS.md

Entry point for any agent (or maintainer) working on this repository. Read this file first. The repository is meant to be durable memory: a fresh session, possibly on another computer, must be able to read a few files and then safely extend, verify, and release the plugin suite.

## 1. What this repository is

The folder name `dsh-plugin-balance-usage` is kept for history; the repository is now a monorepo with three DeepSeek Harness (DSH) plugin packages:

| Package | Directory | Role |
|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | Balance & usage dashboard: platform balances (saved API key), local token spend from sessions, today/week/month table, cache donut & savings, 14-day trend, per-model/per-session breakdown, balance history + threshold alerts, reconciliation calibration, per-turn cost rows with subagent attribution. |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | Collapsible sidebar toolbar with a tool registry. Built-in tools: native multi-monitor screenshot (copy or save PNG; falls back to an in-app region selector) and one-click DSH restart. |
| `dsh-plugin-suite` | `packages/suite` | Meta bundle: `index.js` is `export {};`; its `cordis.patch.yml` inserts rows for the other two packages. One-install entry point. |

- DSH version target: `^0.3.0-rc.1` (`engines.dsh`), tested against DSH `0.3.0-rc.1` on Windows.
- Distribution is **GitHub only** (no npm publish). Run-time install spec: `github:<owner>/<repo>#v<tag>` for the suite; standalone packages add `&path:/packages/<dir>`.
- Updates are **manual**: the user installs a newer tag. There is no auto-update; do not add one without an explicit user request.
- The suite and the two standalone bundles must **never** be enabled at the same time (duplicate plugin rows).
- Skills (`screenplay`, `code-plan-review`, `long-term-memory`), the seven official plugins (`terminal`, `session-search`, `timeline`, `inspector`, `voice-input`, `session-auto-resume`, `feishu`), and ops scripts (`disk-check`, `dsh-data-migrate`) are **not** part of this repository or suite. Do not add them here.

## 2. Reading order for a new session

1. This file (`AGENTS.md`).
2. `docs/STATUS.md` — what actually exists, what is pending, known gaps, next concrete steps.
3. `docs/ROADMAP.md` — backlog (explicitly not committed).
4. `docs/MAINTAINING.md` — practical handbook: add a toolbar tool, change the balance package, release, test, roll back, troubleshoot.
5. `docs/DEVELOPMENT.md` — architecture, counting/pricing rules, RPC contracts, frontend slots, ADRs.

Then, as needed: `docs/CALIBRATION.md` (reconciliation design), `docs/MIGRATION.md` (personal data / machine migration), `docs/HANDOFF.md` (paste-ready takeover prompt), `docs/CHANGELOG.md` (release history), package READMEs, root `README.md`/`README.zh.md`.

The repository is published at `https://github.com/GLSYCOSMIC/dsh-plugin-suite`. First-publication notes are kept in `docs/PUBLISHING.md`; the data-flow and credential-isolation guarantees are in `SECURITY.md` and must stay true.

If a fact here conflicts with the current source or `docs/STATUS.md`, the more recent of source/STATUS wins — and update this file.

## 3. Repo map

```
dsh-plugin-balance-usage/          repository root (folder name kept)
├─ AGENTS.md                       this file
├─ README.md / README.zh.md        public overview (English / Chinese)
├─ SECURITY.md                     data flow, credential isolation, reporting
├─ CONTRIBUTING.md / CONTRIBUTING.zh.md  contribution guide (English / Chinese)
├─ LICENSE                         MIT
├─ .gitignore
├─ packages/
│  ├─ balance-usage/               dsh-plugin-balance-usage
│  │  ├─ index.js                  Host half (RPC, aggregation, pricing, calibration)
│  │  ├─ client.js                 Client half (sidebar entry, page, turn rows)
│  │  ├─ cordis.patch.yml          Loader row: dsh-plugin-balance-usage:usage
│  │  ├─ locale/{en,zh}.json       meta title/description
│  │  ├─ icon.svg                  package icon
│  │  └─ README.md
│  ├─ sidebar-toolkit/             dsh-plugin-sidebar-toolkit
│  │  ├─ index.js                  Host half (capture/restart RPC)
│  │  ├─ client.js                 Client half (toolbar + tool registry)
│  │  ├─ native-capture.ps1        Windows PowerShell 5.1 capture overlay
│  │  ├─ cordis.patch.yml          Loader row: dsh-plugin-sidebar-toolkit
│  │  ├─ locale/{en,zh}.json       meta title/description
│  │  ├─ icon.svg                  package icon
│  │  └─ README.md
│  └─ suite/                       dsh-plugin-suite
│     ├─ index.js                  export {};
│     ├─ cordis.patch.yml          inserts rows for the two packages above
│     ├─ package.json              dependencies pinned to GitHub tag + path
│     ├─ locale/{en,zh}.json
│     ├─ icon.svg
│     └─ README.md
├─ tools/
│  ├─ verify.mjs                   syntax / JSON / package contract / leakage / secret checks
│  ├─ configure-github.mjs         updates GitHub coordinates and repository metadata
│  ├─ release.mjs                  bump versions, re-pin suite deps, strict verify, commit + tag
│  ├─ export-personal.ps1          user-run personal-data backup (copies only)
│  └─ md2html.mjs                  Markdown -> printable HTML for the docs PDF
└─ docs/
   ├─ STATUS.md                    current snapshot (Chinese)
   ├─ ROADMAP.md                   Now / Next / Later / Parked (Chinese)
   ├─ MAINTAINING.md               maintainer handbook (Chinese)
   ├─ MIGRATION.md                 personal-data / machine migration (Chinese)
   ├─ HANDOFF.md                   paste-ready takeover prompt (Chinese)
   ├─ PUBLISHING.md                first-time GitHub publishing checklist (Chinese)
   ├─ DEVELOPMENT.md               development & architecture (Chinese)
   ├─ CALIBRATION.md               reconciliation design (Chinese)
   ├─ CHANGELOG.md                 release history (English)
   └─ dsh-plugin-balance-usage-docs.pdf   generated docs PDF (do not hand-edit)
```

The 0.x package files that used to live at the repository root were removed in 1.0.0. Do not recreate them; the source of truth is `packages/*`.

## 4. Package contracts

These names are compatibility surface. Changing one requires a migration plan and a user-visible note.

| Package | Directory | Host RPC channel | Client locale namespace | Data files | Windows-only |
|---|---|---|---|---|---|
| `dsh-plugin-balance-usage` | `packages/balance-usage` | `/dsh-plugin-balance-usage` | `balance.usage` | `$DSH_HOME/plugin-data/balance-usage/settings.json`, `calibration.json`, `balance-history.json` | none (dashboard is cross-platform) |
| `dsh-plugin-sidebar-toolkit` | `packages/sidebar-toolkit` | `/dsh-plugin-sidebar-toolkit` | `sidebar.toolkit` | `$DSH_HOME/plugin-data/balance-usage/restart-marker.json`, `restart-helper.ps1`, `restart-helper.log` (same directory as before, for continuity) | native screenshot and restart |
| `dsh-plugin-suite` | `packages/suite` | none (`index.js` is `export {};`) | none | none of its own | inherits from the packages it installs |

Loader row ids (do not rename without migration):

| Bundle | Inserted row ids |
|---|---|
| standalone balance | `dsh-plugin-balance-usage:usage` |
| standalone toolkit | `dsh-plugin-sidebar-toolkit` |
| suite | `dsh-plugin-suite:sidebar-toolkit`, `dsh-plugin-suite:balance-usage` |

Other fixed identifiers:

- Sidebar panel id for the dashboard: `dsh-plugin-balance-usage` (also the panel list slot id and main slot key).
- Dashboard slot ids: `sidebar.panellist` (id `dsh-plugin-balance-usage`, order 30), `main` (key `dsh-plugin-balance-usage`), `conversation.chat.turnTail` (id `balance-usage-turn`, order 50).
- Toolkit toolbar: rendered through the `sidebar.footer.action` slot (id `sidebar-toolkit`, order 20, locale namespace `sidebar.toolkit`); the toolbar itself is collapsible, hideable, and leaves a restore dot at the anchor.
- Toolbar localStorage keys: `sidebar-toolkit:toolbar:collapsed`, `sidebar-toolkit:toolbar:hidden` (values `'1'`/`'0'`). These replaced the 0.x `balance-usage:toolbar:*` keys; existing collapsed/hidden prefs reset once.
- Restart helper files stay in `$DSH_HOME/plugin-data/balance-usage/` even though the toolkit owns them.
- `packages/suite/package.json` dependencies use `github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage` and `.../packages/sidebar-toolkit`; keep the tag and subdirectory path in sync on release.

## 5. Invariants (do not break)

1. **No identifier renames without migration.** Host channels, client locale namespaces, sidebar panel id, sidebar/toolbar slot ids, Loader row ids, and toolbar localStorage keys are all compatibility surface. Changing any of them can leave an installed profile with duplicate/orphan rows or lose saved prefs. Update docs and CHANGELOG and provide a migration if a change is truly needed.
2. **The repository is the source of truth; never edit the user's installed profile copy** (for example under `$DSH_HOME/profiles/.../created-plugins`) or other files under `$DSH_HOME`. Install through DSH Plugins / CLI, and ask before switching or restarting the user's live DSH. Do not touch `$DSH_HOME` as part of a docs or code change.
3. **Keep personal data and secrets out of the repo.** No API keys, account identifiers, credentials, personal Windows paths, machine names, local plugin ids, or generated personal data. `node tools/verify.mjs` fails on the known patterns.
4. **Keep the data path compatible.** All plugin data stays under `$DSH_HOME/plugin-data/balance-usage/`; the existing JSON shapes are versioned and must tolerate unknown/corrupt input with safe defaults. Do not move the restart marker/log out of that directory.
5. **Costs are estimates.** Never present them as an official bill. Pricing and aggregation live in the Host; the client only formats what the Host returns. Missing data must not be rendered as `0` or a fabricated value.
6. **Windows-only parts stay clearly labeled.** Screenshot (PowerShell 5.1 / WinForms) and restart (PowerShell helper via WMI `Win32_Process.Create`) are Windows-only. The screenshot must fall back to the in-app selector when PowerShell is unavailable; other platforms must not break the rest of the UI.
7. **Restart interrupts running tasks.** Keep the confirmation step. Never make restart automatic.
8. **Do not add skills, official plugins, or ops scripts** to this repository or the suite.
9. **Suite and standalone bundles are mutually exclusive.** Docs and tooling must say so; do not enable both in one profile.
10. **No credentials, no auto-update, no npm publish** unless the user explicitly changes those decisions.

## 6. Commands

Run from the repository root. Node.js is required for the `.mjs` scripts; the scripts have no third-party dependencies.

```sh
# checks: JS syntax, JSON, package contracts, cross-package leakage, secret/personal patterns
node tools/verify.mjs

# same, but a remaining GitHub placeholder is also a failure (release uses this)
node tools/verify.mjs --strict

# fill GitHub coordinates (first time only; replaces placeholder in package.json, docs, scripts)
node tools/configure-github.mjs <owner>/<repo>

# one release: bump all manifests + suite dependency tags, strict verify, git commit + tag v<version>
node tools/release.mjs <version>

# bump without committing/tagging (then commit and tag manually)
node tools/release.mjs <version> --no-git

# regenerate the printable HTML for the docs PDF (does not create a PDF by itself)
node tools/md2html.mjs <out.html> "<title>" docs/DEVELOPMENT.md docs/CALIBRATION.md ...

# user-run personal-data backup (copies only; never deletes or syncs)
powershell -File tools/export-personal.ps1 -OutDir <dir>
```

- `release.mjs` does **not** push and does not edit `docs/CHANGELOG.md`/README tag examples. Write the CHANGELOG entry (and update pinned tag examples) **before** running it so they land in the release commit. Push only with the user's permission.
- Local install test: in DSH open **Plugins → Add plugin → local directory** and select `packages/balance-usage` and/or `packages/sidebar-toolkit`. Installing `packages/suite` from a local directory resolves its GitHub dependencies, so it needs network access and the pushed tag; for development prefer the standalone packages. The CLI equivalent is `dsh plugin --profile <profile> install <local directory>` (CLI flags change between DSH releases; check `dsh plugin --help`).
- After a Host change, restart DSH. After a Client change, reload the window (`Ctrl+R` / `Cmd+R`). A package that is only present on disk but not installed/enabled in the profile has no effect.

## 7. How to add a toolbar tool (short recipe)

Full version with checks and examples: `docs/MAINTAINING.md`.

1. Add the tool's implementation and a tool object `{ id, icon, title, onClick }` (unique `id`; icon is a rendered element; `onClick` is async and returns `{ tone, text }` for a toast, or `{ capture }` for the in-app screenshot preview). The current registry is the `tools` array (comment `// Tool registry`) inside `apply(ctx)` in `packages/sidebar-toolkit/client.js`; if a tool has been split into its own module, import it and add one entry there.
2. Append the entry to the toolkit's tools array.
3. Add its strings to both the `zh` and `en` blocks of the `DICTIONARIES` object at the top of `packages/sidebar-toolkit/client.js` (search for `tools.screenshot`). `locale/*.json` only carries the meta title/description. Never hardcode one language only.
4. `node tools/verify.mjs`; install the toolkit standalone locally; reload; click the tool; check success toast, error toast, and any confirmation.
5. Update `docs/CHANGELOG.md`, `docs/STATUS.md` if status changed, `docs/ROADMAP.md` if you closed an item, and the tool list in `README.md`, `README.zh.md`, `packages/sidebar-toolkit/README.md`.
6. If the tool needs Host support, add the RPC endpoint to `packages/sidebar-toolkit/index.js` and register its handler (the channel is `/dsh-plugin-sidebar-toolkit`); keep the client on that channel.

## 8. Verification checklist before claiming work is done

- [ ] `node tools/verify.mjs` passes (it checks syntax, JSON, package contracts, cross-package leftovers, and personal/secret patterns). For a release, `--strict` must pass.
- [ ] Manual grep for stale cross-package references when moving code: balance package must not mention toolkit/suite/capture/restart identifiers; toolkit must not mention the balance dashboard/page. `verify.mjs` automates the main tokens — check new tokens too.
- [ ] Install/restart: changed package installed and enabled (standalone **or** suite, never both); Host change → restart DSH; Client change → reload window.
- [ ] Check the UI: dashboard hover entry, page (table/donut/trend/balance/calibration), turn usage line; toolbar screenshot copy + save + cancel, restore dot/hide, restart confirmation and the 「已重启成功」 toast after reload.
- [ ] Data still reads correctly: `settings.json`, `calibration.json`, `balance-history.json`, restart marker/log remain under `$DSH_HOME/plugin-data/balance-usage/`.
- [ ] Docs updated: `DEVELOPMENT.md` if architecture/contracts/counting rules changed, `CHANGELOG.md` entry for the release, `STATUS.md` snapshot, `ROADMAP.md` item moved/closed, package READMEs and root READMEs if user-visible.
- [ ] Release: CHANGELOG written first, then `node tools/release.mjs <version>` (creates tag). Do not push without the user's explicit approval.
- [ ] No personal data/secrets; do not touch the user's profile copy or generated PDF binary.

## 9. Workflow rules

- Docs are part of "done", not an afterthought. A change to a package contract, data format, tool list, or install story must update the relevant docs in the same change.
- One dated entry per release in `docs/CHANGELOG.md`; keep old entries.
- Every release gets a git tag `vX.Y.Z` (normally created by `tools/release.mjs`). Releases are manual; users update by installing the new tag.
- **Never push, force-push, rewrite tags, or create the GitHub repository without the user's explicit permission.** The local git history/tag can be prepared first.
- Ask before installing/restarting the user's live DSH or editing anything under `$DSH_HOME`. Use a scratch/dev profile for experiments when possible.
- Keep the repository self-contained: no generated/personal files, no `node_modules`, no logs.
- `docs/STATUS.md` is the snapshot; `docs/ROADMAP.md` is explicitly uncommitted ideas. Do not present roadmap items as finished.
- Run `node tools/verify.mjs` before finishing, even for docs-only changes (it scans markdown for personal/secret patterns).

## 10. Known gaps (2026-12-15)

- The repository is public at `https://github.com/GLSYCOSMIC/dsh-plugin-suite`; `main` and `v1.0.0` are pushed. Suite dependencies are pinned to that repository and tag.
- End-to-end installation of the suite from GitHub (`github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0`) is still **unverified**. Locally, both standalone packages were installed from their directories into the desktop profile (`application: applied`) and their client slots and Host entries were inspected; a temporary local-dependency copy verified that the suite bundle inserts and loads both rows. The user visually inspected the interface on 2026-12-15 and reported it correct; README screenshots and a complete click-through of the remaining features (dashboard details, screenshot copy/save, restart, calibration) are still pending (see `docs/STATUS.md`).
- The desktop profile runs the two standalone packages (local directory installs); the old local-link package is disabled but still installed for rollback. Installing the suite from GitHub later requires disabling the standalone bundles first. Do not hand-edit the profile.
- Native screenshot and restart are Windows-only; macOS/Linux support is not implemented.
- Restart interrupts running tasks by design.
- The docs PDF (`docs/dsh-plugin-balance-usage-docs.pdf`) is generated from markdown with `tools/md2html.mjs` and was rebuilt for 1.0.0 from `DEVELOPMENT.md`, `CALIBRATION.md`, `MAINTAINING.md`, `MIGRATION.md`, and `CHANGELOG.md`.
- Live data currently on this machine is under `$DSH_HOME`; the repo intentionally contains none of it. See `docs/MIGRATION.md`.

## 11. On this machine (current session)

- The repository is the `dsh-plugin-balance-usage/` folder inside the current DSH workspace; run commands from the repository root.
- DSH is `0.3.0-rc.1` on Windows. The repository is a local git repository on branch `main`; remote `origin` is `https://github.com/GLSYCOSMIC/dsh-plugin-suite.git`, and `main` plus tag `v1.0.0` have been pushed. Check `git status` / `git log` / `git tag` for the current state.
- The desktop profile enables the two standalone packages from local directory links; the old local-link package is disabled but kept for rollback. The repo is the source of truth, not the older installed copy.

Do not write machine-specific absolute paths or usernames into tracked files.
