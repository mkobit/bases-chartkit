# Shared options, formatting & overrides

Use this reference when configuring common options, axis formatting, color scales (`visualMap*`), `echartsOption` overrides, or the raw `type: echarts` view.

The exact options of each view type are in [base-chart-views.schema.json](https://raw.githubusercontent.com/mkobit/bases-chartkit/main/docs/base-chart-views.schema.json).

## Common view options (`BaseChartView.getCommonViewOptions`)

Available on most chart views (views that override options may omit `xAxisProp`, `yAxisProp`, `seriesProp`, or axis options—see per-chart tables):

| Key | Type | Values / format | Notes |
| :--- | :--- | :--- | :--- |
| `theme` | string | `"default"` or custom theme name | Overrides the plugin theme. When `"default"`, uses `obsidian-auto` (`OBSIDIAN_AUTO_THEME_NAME`) from Obsidian CSS variables. See [Theme resolution](#theme-resolution). |
| `height` | string | CSS length, e.g. `"500px"` | Overrides plugin Default Height. |
| `xAxisProp` | property ID | e.g. `note.Date`, `formula.Month` | Primary X / category / path property. |
| `yAxisProp` | property ID | e.g. `note.Revenue` | Primary Y / value property. |
| `seriesProp` | property ID | e.g. `note.Region` | Splits data into multiple series. |
| `showLegend` | boolean | `true` \| `false` | Show chart legend. |
| `legendPosition` | enum | `top` \| `bottom` \| `left` \| `right` | Legend placement. |
| `legendOrient` | enum | `horizontal` \| `vertical` | Legend item flow. |
| `valueFormat` | string | See [Value & axis formatters](#value--axis-formatters) | Formats numbers in tooltips. Also formats the value axis when `yAxisFormat` is not set. |
| `title` | string | Plain text | Chart title and accessibility label. |
| `description` | string | Plain text | Chart subtitle / screen-reader summary. |
| `echartsOption` | string \| object | JSON string or YAML object | Deep-merged into generated `EChartsOption` via `R.mergeDeep`. |

## Axis view options (`BaseChartView.getAxisViewOptions`)

Included on cartesian and selected axis-based views (some views like `scatter-chart`, `bubble-chart`, `effect-scatter-chart`, `candlestick-chart`, `heatmap-chart`, `pareto-chart`, and `combo-chart` omit `flipAxis`):

| Key | Type | Values / format | Notes |
| :--- | :--- | :--- | :--- |
| `xAxisLabel` | string | Plain text | Overrides X axis title (defaults to property `displayName`). |
| `yAxisLabel` | string | Plain text | Overrides Y axis title (defaults to property `displayName`). |
| `xAxisFormat` | string | See [Value & axis formatters](#value--axis-formatters) | Formats X axis tick labels. |
| `yAxisFormat` | string | See [Value & axis formatters](#value--axis-formatters) | Formats Y axis tick labels, and tooltip numbers when `valueFormat` is not set. |
| `xAxisLabelRotate` | number | Degrees, e.g. `45`, `-45` | Rotates X axis labels. |
| `flipAxis` | boolean | `true` \| `false` | Swaps X and Y axes (horizontal bars, etc.). |

## Visual map options (`BaseChartView.getVisualMapViewOptions`)

Included on `calendar-chart`, `heatmap-chart`, `map-chart`, `scatter-chart`, `effect-scatter-chart`, and `polar-scatter-chart`:

| Key | Type | Values / format | Notes |
| :--- | :--- | :--- | :--- |
| `visualMapMin` | number | e.g. `0` | Lower bound of color scale. |
| `visualMapMax` | number | e.g. `100` | Upper bound of color scale. |
| `visualMapColor` | string | Comma-separated colors, e.g. `"#ebedf0,#9be9a8,#40c463,#30a14e,#216e39"` | Color ramp from low to high. |
| `visualMapOrient` | enum | `horizontal` \| `vertical` | VisualMap bar orientation. |
| `visualMapType` | enum | `continuous` \| `piecewise` | Scale style. |

## Value & axis formatters

`valueFormat`, `xAxisFormat`, and `yAxisFormat` support:

- **Currency**: `"currency"` (defaults to `USD`) or `"currency:EUR"`, `"currency:JPY"`, etc.
- **Percent**: `"percent"` or `"%"` (values in `[-1, 1]` are multiplied by 100, formatted to 1 decimal place + `%`).
- **Compact numbers**: `"compact"` (e.g. `1.2K`, `3.4M`).
- **Durations**: `"duration"` or `"duration:ms"` (input in ms) and `"duration:s"` (input in seconds), formatted as `Xd Yh` / `Xh Ym` / `Xm Ys` / `Xs` / `Xms`.
- **Dates**: `"quarter"` / `"Q"` (`Q1`–`Q4`), `"YYYY-[Q]Q"` / `"YYYY-QQ"` (`2024-Q1`), or token patterns using `YYYY`, `YY`, `MMM`, `MM`, `M`, `DD`, `dd`, `D`, `Q`.
- **Template**: Any string containing `{value}`, e.g. `"{value} pts"`.

## Theme resolution

`BaseChartView` resolves the active ECharts theme in this order:

1. **View-level `theme`**: Used when set to a value other than `"default"`. Custom theme names match case-insensitively.
2. **Plugin `selectedTheme` setting**: Used when non-empty and the view uses `"default"`.
3. **Obsidian auto theme (`obsidian-auto`)**: Registered under `OBSIDIAN_AUTO_THEME_NAME` (`"obsidian-auto"`) when Obsidian CSS variables (`--text-normal`, `--background-primary`, or `--interactive-accent`) are available. It derives chart colors, text, backgrounds, borders, fonts, and the categorical palette from the active Obsidian light or dark theme.
4. **Fallback theme**: Uses ECharts `"dark"` when Obsidian dark mode (`body.theme-dark`) is active and CSS variables are absent, or the default ECharts light theme otherwise.

## `echartsOption` override (any chart view)

All views inheriting from `BaseChartView` apply `echartsOption` last using `R.mergeDeep(generatedOption, parsedOverride)`. Pass either a JSON string or a YAML mapping:

```yaml
views:
  - type: bar-chart
    name: Revenue with grid padding
    xAxisProp: note.Month
    yAxisProp: note.Revenue
    echartsOption: |
      {"grid": {"left": 80, "bottom": 60}, "tooltip": {"trigger": "axis"}}
```

`series` has its own rules:

- **Style the generated series**: Leave out `type`. An entry merges into the series with the same `name`, or into the series at the same position if it has no `name`. An entry that matches no series is ignored. A single object applies to every series. The generated data stays.
- **Replace the generated series**: Set `type` on every entry.

```yaml
    echartsOption: |
      {"series": [{"markLine": {"data": [{"type": "average"}]}}]}
```

## Raw `type: echarts` view

Use `type: echarts` when you need full control over ECharts series, transforms, or multi-encoding layouts.

- **Supported view keys**: `echartsOption`, `theme`, `height`.
- **Dataset contract**:
  - `echartsOption` must be a YAML object or JSON/YAML string with a `dataset` object (or array of objects) containing **exactly one** entry with `id: "bases"`.
  - That `id: "bases"` entry **must not** define `source`, `transform`, `fromDatasetIndex`, `fromDatasetId`, `fromTransformResult`, `seriesLayoutBy`, or `sourceHeader` (the plugin injects `source` and `dimensions` from the Bases query).
  - Each injected row in `source` contains all queried properties keyed by property ID (e.g. `note.Category`, `formula.Score`) plus `_file` (note path). Dates serialize to epoch milliseconds.

```yaml
properties:
  note.Month:
    displayName: Month
  note.Revenue:
    displayName: Revenue
views:
  - type: echarts
    name: Custom ECharts bar
    height: "420px"
    echartsOption:
      dataset:
        - id: bases
      xAxis:
        type: category
      yAxis:
        type: value
      series:
        - type: bar
          datasetId: bases
          encode:
            x: note.Month
            y: note.Revenue
```
