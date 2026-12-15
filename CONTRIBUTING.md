# Contributing to dsh-plugin-suite

[中文](CONTRIBUTING.zh.md)

Thanks for taking the time to contribute. This repository is a monorepo with three DeepSeek Harness (DSH) plugin packages. Issues and pull requests are welcome in English or Chinese.

Please read these first:

1. [AGENTS.md](AGENTS.md) — contracts, invariants, commands, and the verification checklist.
2. [docs/STATUS.md](docs/STATUS.md) — the current state and known gaps.
3. [docs/ROADMAP.md](docs/ROADMAP.md) — ideas that are **not** commitments.
4. [docs/MAINTAINING.md](docs/MAINTAINING.md) — how to add a toolbar tool, test, release, and roll back.

## Reporting bugs and proposing features

- Open a GitHub issue with the DSH version, operating system, the affected package, steps to reproduce, expected/actual behavior, and any non-secret log lines or screenshots.
- Do **not** include API keys, account identifiers, personal paths, session logs, or other private data. Crop or blur screenshots before attaching them.
- For security vulnerabilities, follow [SECURITY.md](SECURITY.md) and report privately; do not open a public issue.
- Feature ideas are ideas until they are accepted. Check the roadmap and discuss the use case in an issue first.

## Local development

- Requirements: DSH `^0.3.0-rc.1` on the `0.3.x` line; Windows for the native screenshot and one-click restart; Node.js for the repository scripts only.
- In DSH open **Plugins → Add plugin → local directory** and select `packages/balance-usage` and/or `packages/sidebar-toolkit`.
- For development, use the standalone packages. `packages/suite` resolves its two packages from the GitHub tag and is intended for end-user installation.
- Never enable the suite and the standalone packages at the same time — they insert duplicate Loader rows for the same plugins.
- There is no build step. Edits in the package directories are the code that DSH loads. Reload the window for Client changes and restart DSH for Host changes.
- Node.js is available for verifying the repository, but the plugins do not need Node.js at runtime.

## Pull requests

1. Keep the diff focused and explain what changed and why.
2. Follow the invariants in [AGENTS.md](AGENTS.md). Do not rename Host channels, locale namespaces, panel ids, slot ids, Loader row ids, or toolbar `localStorage` keys without a migration plan.
3. Run:

   ```sh
   node tools/verify.mjs
   # when touching release metadata, also:
   node tools/verify.mjs --strict
   ```

4. Test the changed package in DSH: Host changes need a restart; Client changes need a window reload. Manually check the affected UI and any error paths.
5. Update docs in the same pull request: `docs/CHANGELOG.md` for user-visible changes; `docs/STATUS.md` and `docs/ROADMAP.md` when status changes; `README.md`, `README.zh.md`, and the relevant package READMEs. Add new UI strings to both the `zh` and `en` dictionaries.
6. Do not commit `node_modules`, logs, generated personal data, secrets, or screenshots containing private information.
7. Describe what you tested in the pull request. A UI change is not complete until it has been checked in DSH.

If you only have time for documentation or a small fix, that is welcome too. Run `node tools/verify.mjs` even for docs-only changes.

## Releases and tags

- Releases are manual. Maintainers follow [docs/MAINTAINING.md](docs/MAINTAINING.md): update the changelog and tag examples first, then run `node tools/release.mjs <version>`, and push only with maintainer approval.
- Contributors should not push tags, create releases, move published tags, or publish an npm package.
- Users update by installing a newer tag and replacing the existing entry. There is no auto-update.

## License

By contributing, you agree that your contributions are licensed under the repository's MIT license (see [LICENSE](LICENSE)).
