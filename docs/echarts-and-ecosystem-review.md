# ECharts, plugin API, and agent ecosystem review

Review date: 2026-12-20. Baseline commit: `539b6b03`.

## Summary

- `echarts` in [package.json](../package.json) is already at the latest stable release (`6.1.0`). No dependency upgrade is needed.
- `echarts-wordcloud` is already at the latest stable release (`2.1.0`).
- `obsidian` typings in [package.json](../package.json) (`1.13.1`) lag behind `minAppVersion` in [manifest.json](../manifest.json) (`1.15.1`). The latest npm package (`1.16.0`, published 2026-12-03) is blocked by the 21-day `minimumReleaseAge` in [bunfig.toml](../bunfig.toml) until 2026-12-24.
- The plugin already has strong agent discoverability through [skills/bases-chartkit/SKILL.md](../skills/bases-chartkit/SKILL.md), the raw `echarts` view, and `REGISTERED_CHART_VIEW_TYPES`.
- The main opportunities are Obsidian CLI handler integration (`Plugin#registerCliHandler`), aligning the `obsidian` npm dependency with `minAppVersion`, keeping skill documentation aligned with theme resolution, and adding validation feedback for `echartsOption` overrides.

## ECharts release evaluation

### Registry status

Checked via `npm view` on 2026-12-20:

- `echarts`: `latest` is `6.1.0` (published `2026-05-19T17:52:11.076Z`). `rc` is `6.1.0-rc.2`. `6.2.0` is an upcoming milestone and is not released on npm.
- `echarts-wordcloud`: `latest` is `2.1.0`.
- `obsidian`: `latest` is `1.16.0` (published `2026-12-03T00:55:23.696Z`, 17 days old on 2026-12-20). `1.14.4` (published `2026-10-08T22:27:35.586Z`) is eligible under `minimumReleaseAge = 1814400` (21 days), but no `1.15.x` package was published to npm.

Decision: Do not modify [package.json](../package.json), `bun.lock`, or `docs/images/chart-types/`.

### ECharts 6.1.0 impact check

Relevant changes in [Apache ECharts 6.1.0](https://echarts.apache.org/en/changelog.html#v6-1-0):

- `tooltip.valueFormatter` second parameter changed from `dataIndex` to `rawDataIndex`.
  - Code check: [src/charts/transformers/pareto.ts](../src/charts/transformers/pareto.ts) defines `valueFormatter: (value: unknown) => ...` and reads only the first parameter. No impact.
- `axis.startValue` and `axis.min` are decoupled.
  - Code check: [src/views/chart-resize.ts](../src/views/chart-resize.ts) reads `startValue` from `dataZoom` state, not from axis configuration. No impact.
- Shape series (`bar`, `pictorialBar`, `candlestick`, `boxplot`) prevent grid edge overflow by default unless `axis.containShape: false` is set.
  - Code check: [src/charts/transformers/grid.ts](../src/charts/transformers/grid.ts) already uses ECharts 6's `outerBoundsMode: 'same'`.
- Security fix for CVE-2026-45249 (unescaped HTML in `lines` series tooltip via `series.data[i].name`) is already included in `6.1.0` ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-45249)).

## Plugin API and configuration surface review

### Strengths

- **Canonical view registry**: [src/charts/registered-views.ts](../src/charts/registered-views.ts) defines `REGISTERED_CHART_VIEW_TYPES` (37 registered Bases view types: 36 typed views plus `echarts`).
- **Safe raw `echarts` dataset contract**: [src/charts/dataset.ts](../src/charts/dataset.ts) rejects forbidden keys (`source`, `transform`, `fromDatasetIndex`, `fromDatasetId`, `fromTransformResult`, `seriesLayoutBy`, `sourceHeader`) on the `id: 'bases'` entry and returns typed `{ ok: false; error: string }` errors. [src/views/echarts-view.ts](../src/views/echarts-view.ts) surfaces YAML parse, root-shape, dataset, and render errors in the view status container.
- **Accessibility defaults**: [src/views/chart-accessibility.ts](../src/views/chart-accessibility.ts) sets `role="img"`, `aria-label`, and `aria-describedby` with title and summary fallbacks.
- **Minimal plugin surface**: [src/main.ts](../src/main.ts) keeps plugin state small (`settings`, `activeCharts`) and registers two Obsidian commands via [src/views/chart-commands.ts](../src/views/chart-commands.ts) (`open-active-chart-fullscreen`, `copy-active-chart-png`).

### Gaps found

1. **Silent fallback on invalid `echartsOption` overrides**: [src/charts/option-override.ts](../src/charts/option-override.ts) catches JSON parse errors and ignores non-object overrides without logging or displaying a notice. Agents or users writing invalid JSON in `echartsOption` on typed chart views get no feedback.
2. **Stale `obsidian` package version**: [package.json](../package.json) pins `"obsidian": "1.13.1"` while [manifest.json](../manifest.json) sets `"minAppVersion": "1.15.1"`. [CHANGELOG.md](../CHANGELOG.md) for `0.4.0` also still references `1.13.4` from an earlier bump.
3. **Theme doc drift in agent skill**: [skills/bases-chartkit/references/shared-options-and-overrides.md](../skills/bases-chartkit/references/shared-options-and-overrides.md) states that Obsidian dark mode uses ECharts `'dark'` when `theme` is `"default"`, whereas [src/charts/obsidian-theme.ts](../src/charts/obsidian-theme.ts) also provides `OBSIDIAN_AUTO_THEME_NAME = 'obsidian-auto'` derived from CSS custom properties.
4. **No programmatic schema export**: The plugin uses `zod` in [src/theme-validation.ts](../src/theme-validation.ts), [src/json-parsing.ts](../src/json-parsing.ts), and [src/views/map-chart-view.ts](../src/views/map-chart-view.ts), but view option keys and contracts are documented only in prose across Markdown files and `static getViewOptions()`.

## Obsidian and agent ecosystem fit

### Ecosystem context

- **Obsidian official CLI (1.12+)**: Released in general availability in Obsidian `1.12.4` ([Obsidian changelog](https://obsidian.md/changelog/)). It operates directly on a running vault so file operations preserve internal links and caches.
- **Obsidian 1.15+ plugin CLI handlers**: Obsidian `1.15` added top-level `await` in `eval` and `Plugin#registerCliHandler('<plugin-id>:<action>', ...)` so plugins can expose structured commands to the Obsidian CLI ([Obsidian changelog](https://obsidian.md/changelog/)).
- **In-repo agent skill**: [README.md](../README.md) already documents `npx skills add mkobit/bases-chartkit` backed by [skills/bases-chartkit/SKILL.md](../skills/bases-chartkit/SKILL.md).

### High-leverage opportunities

1. **Register Obsidian CLI handlers**: After updating `obsidian` typings to `1.16.0` (eligible after 2026-12-24), expose read-only discovery handlers first (for example `bases-chartkit:list-views` and `bases-chartkit:describe-view`) and optionally `bases-chartkit:validate-option` so coding agents can inspect exact view option keys and validate `echarts` specs without parsing TypeScript source.
2. **Surface `echartsOption` override errors**: Return a structured parse result from `applyOptionOverride` or show a non-blocking warning when an override string fails to parse or is not a plain object.
3. **Sync skill reference with runtime theme behavior**: Update [skills/bases-chartkit/references/shared-options-and-overrides.md](../skills/bases-chartkit/references/shared-options-and-overrides.md) to describe `obsidian-auto` theme derivation accurately.
4. **Generate or verify view-option contract tests**: Add a lightweight check that ensures every view type in `REGISTERED_CHART_VIEW_TYPES` appears in [skills/bases-chartkit/SKILL.md](../skills/bases-chartkit/SKILL.md) and its reference tables so skill docs do not drift when chart types change.

## Sources

- [Apache ECharts changelog (6.1.0)](https://echarts.apache.org/en/changelog.html#v6-1-0)
- [Apache ECharts 6.1.0 upgrade guide](https://echarts.apache.org/handbook/en/basics/release-note/v6-upgrade-guide/)
- [CVE-2026-45249 (NVD)](https://nvd.nist.gov/vuln/detail/CVE-2026-45249)
- [Obsidian changelog](https://obsidian.md/changelog/)
- npm registry metadata (`npm view echarts`, `npm view echarts-wordcloud`, `npm view obsidian`) queried on 2026-12-20
