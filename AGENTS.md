# Bases Chart Kit

Obsidian plugin using Apache ECharts and the Obsidian Bases API.

## Conventions and pointers

- Use `bun` and `mise` (refer to [package.json](package.json) and [.mise/](.mise/)). Run `mise run check` for typecheck, lint, quality budgets, and unit tests.
- Use `remeda` for multi-step data pipelines.
- **Localization**: Add keys in [en.json](src/lang/locales/en.json) and read [src/lang/AGENTS.md](src/lang/AGENTS.md).
- **Chart transformers**: Read [src/charts/AGENTS.md](src/charts/AGENTS.md) for the integration map and [dataviz.md](.agents/references/dataviz.md) for palette and axis rules.
- **Example vault**: Read [scripts/vault-gen/AGENTS.md](scripts/vault-gen/AGENTS.md) for layout and demo-data rules.
- **End-to-end tests**: Read [e2e/AGENTS.md](e2e/AGENTS.md) for `evaluateObsidian` isolation and internal API typing.

## Screenshot review

Programmatic tests only verify that the chart canvas mounts and series data loads.
They do not catch visual defects such as solid fills, missing links, unscaled symbols, or overlapping labels.
Before you commit changes to documentation screenshots:

1. Save baseline images: `cp -r docs/images/chart-types /tmp/chart-baseline`.
2. Generate candidate docs images: `bun run docs:screenshots:docs` (or `bun run docs:screenshots:docs:headless`). Full surveys write to `.test-output/chart-types-light` / `.test-output/chart-types-dark` via `bun run docs:screenshots` / `bun run docs:screenshots:dark`.
3. Inspect changed `.webp` images in `docs/images/chart-types/` for shapes, colors, layout, and label readability.
4. Compare pixel differences: `bun run docs:screenshots:compare /tmp/chart-baseline docs/images/chart-types`.
5. Keep deterministic chart differences under 1%. Ignore expected differences in `graph` (iterative physics) and `effect-scatter` (continuous ripple).

## Dependency installation

[bunfig.toml](bunfig.toml) sets `minimumReleaseAge` to reject newly published packages. If `bun install` fails to find a package, do not bypass `minimumReleaseAge` or change the package manager. Install an older, stable version instead.

## Issue tracking

Track follow-up work with `bd` in stealth mode (local-only, not tracked by Git). Run `bd prime --stealth` for workflow context. Use label `model-reasoning:high` for issues that need high-reasoning models. Sync across machines manually with `bd dolt push` and `bd dolt pull`.

## Git

`main` is protected and rejects direct pushes (GH013). Open a pull request instead. Ask the user before you run `git push`, merge a pull request, or perform another shared-state action.
Never merge `release-please` PRs (`release-please--branches--main` / `chore(main): release ...`) without explicit maintainer approval.

## Pull request titles

Use the PR title as the squash commit title. Release Please reads that commit, and its type controls the changelog.
Select the type by the effect on plugin users:

- Use `feat:`, `fix:`, or `perf:` for a change in plugin behavior.
- Use `docs:` only for documentation that plugin users read.
- Use `ci:`, `test:`, `build:`, `refactor:`, or `chore:` for tooling, tests, and agent instructions. The changelog hides these types, and they do not open a release PR.
- Do not put a behavior change in a `deps:` PR. The changelog then does not explain it.

## Docker sandbox

Run checks inside the Docker Sandbox with the explicit environment file:

```bash
sbx env exec .sbx/sbxenv.yaml -- mise run check
```
