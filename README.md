# Bases Chart Kit

[![Obsidian Badge](https://img.shields.io/badge/obsidian-plugin-7a3ee8?logo=obsidian)](https://obsidian.md/)
[![CI](https://github.com/mkobit/bases-chartkit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mkobit/bases-chartkit/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/mkobit/bases-chartkit)](https://github.com/mkobit/bases-chartkit/releases)
[![CalVer](https://img.shields.io/badge/CalVer-YYYY.M.D-blue)](RELEASING.md#versioning-and-changelog)
[![Changelog](https://img.shields.io/badge/changelog-view-blue)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Bun](https://img.shields.io/badge/Bun-%23000000.svg?style=flat&logo=bun&logoColor=white)](https://bun.sh)

## Project summary

Bases Chart Kit is a visualization-heavy plugin for Obsidian that bridges the gap between your vault's data and powerful, interactive charts.

By leveraging the **Obsidian Bases API** for data querying and **Apache ECharts** for rendering, this plugin allows you to create dynamic visualizations driven directly by the properties in your notes.

## Goals

- **Data-Driven**: Utilize the Obsidian Bases API to query and aggregate data from your vault properties efficiently.
- **Advanced Visualization**: Provide a comprehensive suite of chart types (Bar, Line, Pie, Scatter, Heatmap, and more) using the robust Apache ECharts library.
- **Flexible Configuration**: Enable users to define and customize views using intuitive configuration files (`.base` files) or UI-based settings.
- **Performance**: Ensure high performance and responsiveness, even with large datasets, by using optimized data structures and chart rendering techniques.
- **Extensibility**: Lay the groundwork for future integrations, such as Mermaid diagrams or custom chart types.

## Installation

### Requirements

- Obsidian `1.15.1` or later.
- The Obsidian **Bases** core plugin enabled.
- Desktop and mobile support (`isDesktopOnly: false`).

### Install beta releases with BRAT

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) community plugin in Obsidian.
2. Add `mkobit/bases-chartkit` as a beta plugin in BRAT settings.
3. Enable **Bases Chart Kit** in **Settings → Community plugins**.

### Install manually from GitHub releases

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest GitHub release.
2. Copy them to `<vault>/.obsidian/plugins/bases-chartkit/`.
3. Enable **Bases Chart Kit** in **Settings → Community plugins**.

## Usage

Create a minimal sample `.base` file to visualize your data. For example, to analyze stock data with a candlestick chart:

```yaml
properties:
  note.Date:
    displayName: Date
  note.Open:
    displayName: Open price
  note.Close:
    displayName: Close price
  note.High:
    displayName: High price
  note.Low:
    displayName: Low price
views:
  - type: candlestick-chart
    name: AAPL stock analysis
    xAxisProp: note.Date
    openProp: note.Open
    closeProp: note.Close
    highProp: note.High
    lowProp: note.Low
    showLegend: true
    filters:
      and:
        - note.Symbol == "AAPL"
```

This configuration extracts the Date, Open, Close, High, and Low properties from your vault's notes that contain stock data for "AAPL" and renders a candlestick chart representing the stock analysis.

Bases Chart Kit registers 37 chart view types.
See [Chart types reference](docs/chart-types.md) for the full list and `.base` configuration examples.

![AAPL stock analysis candlestick chart](docs/images/chart-types/candlestick-basic--aapl-stock-analysis.webp)

### Show a chart inside a note

Obsidian can show a base inside a Markdown note, and chart views work there without other setup.

- To show a view of a `.base` file, embed it: `![[Expenses.base#Spend by department]]`.
- To keep the chart definition in the note, write the same YAML in a `base` code block:

````markdown
```base
views:
  - type: bar-chart
    name: Spend by department
    xAxisProp: note.Department
    yAxisProp: note.Spend
    height: 320px
    filters:
      and:
        - file.folder == "expenses"
```
````

### Edit `.base` files with autocomplete

[base-chart-views.schema.json](docs/base-chart-views.schema.json) is a JSON Schema of all chart views and their options.
An editor that supports YAML schemas can then suggest option names and values.
For example, in Visual Studio Code, install the [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml) and add this to `settings.json`:

```json
{
  "files.associations": { "*.base": "yaml" },
  "yaml.schemas": {
    "https://raw.githubusercontent.com/mkobit/bases-chartkit/main/docs/base-chart-views.schema.json": "*.base"
  }
}
```

The schema reports missing required options and incorrect values.
It does not report unknown keys, because Obsidian and other plugins add their own keys.

If a view has a value that the chart cannot read, the chart uses the default value and shows a message at its lower edge.

### Note interactivity

Charts link back to the source notes in your vault:

- **Mod+click** (`Cmd+click` on macOS, `Ctrl+click` on Windows and Linux) opens the linked note.
- **Mod+hover** shows the Obsidian page preview popover.
- **Right-click** opens the Obsidian file menu for the note. When multiple notes map to one data point, a menu lets you choose which note to open.

### Commands and toolbar actions

Each chart view includes a toolbar and registers two Obsidian commands for the active chart:

- **Open active chart in full screen** (`open-active-chart-fullscreen`): Opens the active chart in a full-screen modal.
- **Copy active chart as PNG** (`copy-active-chart-png`): Copies the active chart canvas to the clipboard as a PNG image.

### Customizing charts with `echartsOption` and the `echarts` view

- **Preset view overrides (`echartsOption`)**: Preset chart views accept a JSON string (or plain object in `.base` YAML) in `echartsOption`. The plugin deep-merges it into the generated ECharts option so you can adjust layout, tooltips, or styling without leaving the preset UI.
  - To style the generated series, write `series` entries without `type`. An entry applies to the series with the same `name`, or to the series at the same position if it has no `name`. A single `series` object applies to every series.
  - To replace the generated series, set `type` on every entry.
- **Generic `echarts` view**: Use `type: echarts` to author a full ECharts configuration as YAML in `echartsOption`. Declare a `dataset` entry with `id: bases` so the plugin injects the active Bases query result (`dimensions`, `source`, and per-row `_file` for note interactivity).

## Configuration

The plugin provides user-configurable settings in **Settings → Bases Chart Kit**:

- **Default chart height**: Sets the default height for rendered charts (default: `100%`; accepts CSS lengths such as `500px` or `50vh`). Inside a note, a percentage has no effect, and the chart is 400 px high. In a panel with a fixed height, such as a Canvas card or a dashboard panel, one chart fills the panel. A chart less than 400 px wide or 320 px high uses a compact layout: for example, it has no legend for only one series, and a low chart has no description or zoom slider. Values in `echartsOption` have priority over this layout.
- **Positive value color**: Sets the color for upward trends or positive values (for example, in candlestick charts).
- **Negative value color**: Sets the color for downward trends or negative values.
- **Default global theme**: Sets the fallback ECharts theme for all charts unless overridden in a view.
- **Custom themes**: Defines and manages custom JSON-based ECharts themes.

### Language

The plugin uses the language that you select in Obsidian. English and Simplified Chinese are available. All other languages show English text.
Words that a chart itself makes, such as "Unknown" and "Increase", are in English only.
To add a language, see [src/lang/AGENTS.md](src/lang/AGENTS.md).

### Chart themes and visual styling

In this plugin, a **theme** is an Apache ECharts visual theme definition (color palettes, font styles, component backgrounds, and item styles).
The plugin resolves the active theme for each chart in strict 4-level precedence:

1. **Per-view `theme` override**: A `theme` set in a `.base` view definition (or selected in Bases view options) when not set to `default`.
2. **Global default theme**: The **Default global theme** setting in **Settings → Bases Chart Kit** when set.
3. **Automatic Obsidian theme (`obsidian-auto`)**: A theme built from Obsidian CSS variables (`--text-normal`, `--background-primary`, `--interactive-accent`, and Obsidian palette colors) when available.
4. **Fallback light or dark theme**: ECharts' built-in `'dark'` theme when Obsidian uses dark mode (`theme-dark`), or the default ECharts light theme otherwise.

Charts have no entrance animation, ripple, or layout movement when the operating system setting to reduce motion is on.

To add custom themes, paste theme JSON from the [ECharts Theme Builder](https://echarts.apache.org/theme-builder/) into **Settings → Bases Chart Kit → Custom themes**.

## Troubleshooting and known limitations

- **Malformed `echartsOption` on preset views**: Preset views show an Obsidian notice for invalid JSON or non-object `echartsOption` values. The chart still renders with the base option so the view stays usable. The generic `echarts` view shows YAML parse, dataset, and render errors directly inside the view.
- **`map-chart` map file requirement**: `map-chart` requires a valid GeoJSON or SVG file in your vault specified by `mapFile`, and region values in `regionProp` must match the feature names in the GeoJSON file or the `name` attributes in the SVG file.
- **`sankey-chart` cycle rejection**: `sankey-chart` requires a directed acyclic graph (DAG). Self-links are dropped automatically, and cycles (such as A → B → A) prevent the chart from rendering. The view shows an error message until you remove the cycle. Use `chord-chart` for flows in both directions.
- **`combo-chart` duplicate categories**: When multiple rows share the same X-axis category within a series (or overlay), `combo-chart` uses the first matching row instead of aggregating values.

## AI agent skill

This repository ships a user-facing [Agent Skills](https://agentskills.io) package at [`skills/bases-chartkit/`](skills/bases-chartkit/SKILL.md) to help AI assistants choose registered chart view types, write valid `.base` view options, and structure note frontmatter.

### Install or update with the Skills CLI

```bash
npx skills add mkobit/bases-chartkit
```

Re-run the same command to update to the latest skill files.

### Manual installation

Copy `skills/bases-chartkit/` from this repository into your agent harness's skills directory (for example, `~/.claude/skills/bases-chartkit/`, `~/.codex/skills/bases-chartkit/`, or `~/.gemini/antigravity/skills/bases-chartkit/`), or into a project-local `.claude/skills/bases-chartkit/` or `.agents/skills/bases-chartkit/` directory.

## Development

This project uses [Bun](https://bun.sh/) and [mise](https://mise.jdx.dev/).

### Prerequisites

- Node.js (v22 recommended)
- Bun
- mise (optional, recommended for task workflows)

### Setup

Install dependencies:

```bash
bun install
```

### Docker sandbox setup (optional)

The sandbox mounts the checkout, including ignored files, so start it from a fresh clone.
To run commands inside the Docker Sandbox, pass the environment file:

```sh
sbx env exec .sbx/sbxenv.yaml -- mise run dev:check
```

To add a personal host layer (for example, `~/.local/share/sbx/personal/personal.sbxenv.yaml`):

```sh
sbx env run .sbx/sbxenv.yaml
sbx env run .sbx/sbxenv.yaml ~/.local/share/sbx/personal/personal.sbxenv.yaml
sbx env exec .sbx/sbxenv.yaml ~/.local/share/sbx/personal/personal.sbxenv.yaml -- mise run dev:check
```

### Task workflows (mise)

This project uses `mise` task definitions in `.mise/` for task DAG resolution, parallel checks, and build caching:

- `mise run dev:check`: Runs all verification checks (typecheck, lint, formatting, quality ratchet, and unit tests) in parallel.
- `mise run build`: Builds the production artifact (`main.js`) after typecheck, with source/output caching.
- `mise run test`: Runs unit tests.
- `mise run test:coverage`: Runs unit tests with coverage reporting.
- `mise run docs:screenshots:compare`: Compares two directories of WebP or PNG screenshots for pixel differences.
- `mise run vault:dev`: Installs the plugin into the example vault and launches sandboxed Obsidian.
- `mise run ci`: Runs the full check suite, production build, and headless E2E tests locally.
- `mise tasks ls`: Lists all available tasks and descriptions.

### Building

To build the plugin in watch mode (for development):

```bash
bun run dev
```

To build for production (via `bun` or `mise`):

```bash
bun run build
# or
mise run build
```

### Automated testing

We use `bun test` with a Chrome DevTools Protocol client (`scripts/run-e2e.ts`) for end-to-end testing.

```bash
bun run test:e2e
```

The e2e runner downloads a sandboxed Linux Obsidian AppImage to `.obsidian-cache/` on first run and launches one Obsidian instance per suite against a temp-copied vault.
For more details, see [`e2e/AGENTS.md`](e2e/AGENTS.md).

### Manual testing

To test the plugin against a real Obsidian instance using the canonical in-repo `bases-chartkit-example-vault/`:

```bash
mise run vault:dev
# or
bun run build      # generate main.js / styles.css
bun run vault:dev  # downloads sandboxed Obsidian (one-time, cached) and launches it
```

The launcher uses [Obsidian's official CLI](https://obsidian.md/help/cli) via `scripts/obsidian-cli.ts`. On WSL2, GUI rendering goes through WSLg.

To install the built plugin into the example vault without launching (e.g. for use with your own Obsidian):

```bash
bun run vault:install
```

This populates `bases-chartkit-example-vault/.obsidian/plugins/bases-chartkit/` with the freshly built `main.js`, `manifest.json`, and `styles.css`.

### Resources

For more information on building Obsidian plugins, refer to the official documentation:
-   [Build a plugin - Obsidian Developer Docs](https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin)

### License

MIT License

## Release policy

Plugin releases use unprefixed UTC Calendar Versioning in the form `YYYY.M.D` (for example, `2026.12.24`).
Unpadded month and day values fit the numeric version format that Obsidian requires.
Until the first stable release (`"prerelease": true` in `release-please-config.json`), releases use a `-beta.N` suffix (for example, `2026.12.24-beta.1`).
`N` increases when multiple beta releases publish on the same UTC day.
`.github/workflows/release-please.yml` automates daily UTC CalVer versioning with `scripts/release/run-release-please.ts` and `scripts/release/calver-versioning-strategy.ts`.
`scripts/release/validate-metadata.ts` validates both `YYYY.M.D` and `YYYY.M.D-beta.N` tags.

See [RELEASING.md](RELEASING.md) for the full release procedure and `Release-As:` overrides.

[Obsidian release requirements](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin) · [Release Please version overrides](https://github.com/googleapis/release-please#how-do-i-change-the-version-number)
