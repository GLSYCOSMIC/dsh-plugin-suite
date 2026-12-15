# dsh-plugin-suite

The **meta bundle** of the DSH plugin suite (v1.0.0). It contains no UI and no runtime code of its own — `index.js` is `export {};` — and exists to install both packages with one plugin entry.

## What it does

- `cordis.patch.yml` inserts the two Loader rows:

  | Row id | Package |
  |---|---|
  | `dsh-plugin-suite:sidebar-toolkit` | `dsh-plugin-sidebar-toolkit` |
  | `dsh-plugin-suite:balance-usage` | `dsh-plugin-balance-usage` |

- `dependencies` pin the two packages to a GitHub tag and subdirectory:

  ```json
  "dsh-plugin-balance-usage": "github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/balance-usage",
  "dsh-plugin-sidebar-toolkit": "github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0&path:/packages/sidebar-toolkit"
  ```

## Install

In DSH open **Plugins → Add plugin** and paste:

```text
github:GLSYCOSMIC/dsh-plugin-suite#v1.0.0
```

See the [root README](../../README.md) for the full install and update instructions.

## Important limitations

- The suite resolves its two packages from the GitHub repository at the pinned tag, so installing it needs network access to GitHub. For development, install the two standalone packages locally instead.
- **Never enable the suite and the standalone packages at the same time.** They insert different Loader rows for the same plugins, producing duplicate plugin rows. Replace/turn off one side before enabling the other.
- **Updates are manual**: install a newer tag (for example `...#v1.1.0`). There is no auto-update.
- The suite itself owns no data files. The two packages keep their data under `$DSH_HOME/plugin-data/balance-usage/`.

## Docs

- [Repository README](../../README.md) / [中文](../../README.zh.md)
- [AGENTS.md](../../AGENTS.md) — maintenance entry point and invariants
- [docs/MAINTAINING.md](../../docs/MAINTAINING.md) — release and rollback steps
- [docs/DEVELOPMENT.md](../../docs/DEVELOPMENT.md) — package contracts

## License

MIT. See [LICENSE](../../LICENSE).
