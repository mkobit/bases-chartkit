# Cartesian & statistical charts

Use this reference for line, area, bar, stacked bar, combo, waterfall, pareto, histogram, boxplot, candlestick, pictorial bar, and bullet charts.

All views below inherit common options (`theme`, `height`, `title`, `description`, `showLegend`, `legendPosition`, `legendOrient`, `valueFormat`, `echartsOption`) unless noted otherwise. See [shared-options-and-overrides.md](shared-options-and-overrides.md) for common, axis, and formatter details.

## View type & config key matrix

| `type` | Required property keys | Optional property / chart-specific keys | Axis options |
| :--- | :--- | :--- | :--- |
| `line-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `smooth` (bool), `showSymbol` (bool), `areaStyle` (bool) | All axis options |
| `area-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `smooth` (bool), `showSymbol` (bool), `stack` (bool) | All axis options |
| `bar-chart` | `xAxisProp`, `yAxisProp` | `seriesProp` | All axis options |
| `stacked-bar-chart` | `xAxisProp`, `yAxisProp`, `seriesProp` | — | All axis options |
| `combo-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `primaryType` (`bar` \| `line`), `primaryStack` (bool), `overlayProp` (prop), `overlayType` (`line` \| `bar` \| `scatter`), `overlayDualAxis` (bool), `overlayYAxisLabel` (string), `overlayYAxisFormat` (string), `smooth` (bool), `showSymbol` (bool) | Axis options except `flipAxis` |
| `waterfall-chart` | `xAxisProp`, `yAxisProp` | `totalProp` (boolean prop; no `seriesProp`) | All axis options |
| `pareto-chart` | `xAxisProp`, `yAxisProp` | (no `seriesProp`; auto-sorts descending + adds cumulative % line) | Axis options except `flipAxis` |
| `histogram-chart` | `valueProp` | `binCount` (string, e.g. `"10"`) | All axis options |
| `boxplot-chart` | `xAxisProp`, `yAxisProp` | `seriesProp` | None |
| `candlestick-chart` | `xAxisProp`, `openProp`, `closeProp`, `lowProp`, `highProp` | `theme`, `height` only (no common `showLegend`/`title`/`echartsOption` in UI, though `BaseChartView` reads them if set) | Axis options except `flipAxis` |
| `pictorial-bar-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `symbol` (`circle` \| `rect` \| `roundRect` \| `triangle` \| `diamond` \| `pin` \| `arrow` \| `none`), `symbolRepeat` (`false` \| `true` \| `fixed`), `symbolClip` (bool), `symbolSize` (string) | All axis options |
| `bullet-chart` | `xAxisProp`, `valueProp` | `targetProp`, `rangeLowProp`, `rangeMidProp`, `rangeHighProp` (no `seriesProp`) | All axis options |

## Note frontmatter shapes & `.base` examples

### Standard cartesian (`line-chart`, `area-chart`, `bar-chart`, `stacked-bar-chart`, `pareto-chart`, `pictorial-bar-chart`, `boxplot-chart`)

One note per observation with scalar properties:

```yaml
---
Date: 2024-03-01
Region: North America
Revenue: 42000
---
```

Binding a `formula.<name>` (e.g. formatted date) to an axis:

```yaml
properties:
  note.Date:
    displayName: Date
  note.Region:
    displayName: Region
  note.Revenue:
    displayName: Revenue
formulas:
  FormattedDate: 'Date.format("YYYY-MM")'
views:
  - type: area-chart
    name: Stacked revenue by region
    xAxisProp: formula.FormattedDate
    yAxisProp: note.Revenue
    seriesProp: note.Region
    stack: true
    showLegend: true
```

### `combo-chart`

Combines a primary series (`xAxisProp` + `yAxisProp`, optionally grouped by `seriesProp` and stacked with `primaryStack: true`) with an `overlayProp` series on the same or secondary Y axis (`overlayDualAxis: true`):

```yaml
views:
  - type: combo-chart
    name: Revenue vs margin
    xAxisProp: note.Quarter
    yAxisProp: note.Revenue
    primaryType: bar
    overlayProp: note.Margin
    overlayType: line
    overlayDualAxis: true
    overlayYAxisLabel: Margin %
    overlayYAxisFormat: percent
    smooth: true
    showLegend: true
```

### `waterfall-chart`

Each note is a step with a numeric delta in `yAxisProp` and an optional boolean `totalProp` marking absolute balance rows (drawn from zero, resetting the running sum):

```yaml
---
Step: Q1 Revenue
Change: 125000
IsTotal: false
---
```

```yaml
views:
  - type: waterfall-chart
    name: Budget waterfall
    xAxisProp: note.Step
    yAxisProp: note.Change
    totalProp: note.IsTotal
```

### `candlestick-chart`

Each note represents one time period with four numeric OHLC properties:

```yaml
---
Date: 2024-01-15
Open: 182.5
Close: 185.9
Low: 181.2
High: 186.4
---
```

```yaml
views:
  - type: candlestick-chart
    name: OHLC price action
    xAxisProp: note.Date
    openProp: note.Open
    closeProp: note.Close
    lowProp: note.Low
    highProp: note.High
```

### `bullet-chart`

Each note is one KPI row with a primary `valueProp`, optional `targetProp` marker, and optional qualitative band thresholds (`rangeLowProp`, `rangeMidProp`, `rangeHighProp`):

```yaml
---
Metric: Revenue Growth
Value: 170
Target: 164
RangeLow: 118
RangeMid: 143
RangeHigh: 167
---
```

```yaml
views:
  - type: bullet-chart
    name: KPI bullet chart
    xAxisProp: note.Metric
    valueProp: note.Value
    targetProp: note.Target
    rangeLowProp: note.RangeLow
    rangeMidProp: note.RangeMid
    rangeHighProp: note.RangeHigh
```
