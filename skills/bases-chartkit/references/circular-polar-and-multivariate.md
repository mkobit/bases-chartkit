# Circular, polar & multivariate charts

Use this reference for scatter, effect scatter, bubble, pie, rose, funnel, gauge, heatmap, radar, radial bar, polar line, polar scatter, parallel coordinates, and word cloud charts.

See [shared-options-and-overrides.md](shared-options-and-overrides.md) for common, axis, `visualMap*`, and formatter details.

## View type & config key matrix

| `type` | Required property keys | Optional / chart-specific keys | Axis / VisualMap |
| :--- | :--- | :--- | :--- |
| `scatter-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `sizeProp` | Axis (no `flipAxis`) + VisualMap |
| `effect-scatter-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `sizeProp` | Axis (no `flipAxis`) + VisualMap |
| `bubble-chart` | `xAxisProp`, `yAxisProp` | `sizeProp` (recommended), `seriesProp` | Axis (no `flipAxis`) |
| `pie-chart` | `xAxisProp`, `yAxisProp` | `donut` (bool), `innerRadius` (string \| number), `outerRadius` (string \| number), `padAngle` (number), `borderRadius` (number) | None |
| `rose-chart` | `xAxisProp`, `yAxisProp` | `roseType` (`radius` \| `area`), `innerRadius` (string \| number), `outerRadius` (string \| number), `padAngle` (number), `borderRadius` (number) | None |
| `funnel-chart` | `xAxisProp`, `yAxisProp` | `sort` (`descending` \| `ascending` \| `none`), `funnelAlign` (`left` \| `right` \| `center`), `gap` (number), `borderRadius` (number); no `seriesProp` | None |
| `gauge-chart` | `yAxisProp` | `aggregation` (`sum` \| `avg` \| `min` \| `max` \| `last`, default `sum`), `minVal` (number, default `0`), `maxVal` (number, default `100`), `colorBands` (`"threshold:color,..."`); no `xAxisProp` or `seriesProp` | None |
| `heatmap-chart` | `xAxisProp`, `yAxisProp`, `valueProp` | `theme`, `height` | Axis (no `flipAxis`) + VisualMap |
| `radar-chart` | `xAxisProp`, `metricProps` (or `yAxisProp`) | `seriesProp`, `shape` (`polygon` \| `circle`), `areaStyle` (bool), `fillArea` (bool), `areaOpacity` (number) | None |
| `radial-bar-chart` | `xAxisProp`, `yAxisProp` | `seriesProp`, `stack` (bool), `flipAxis` (bool) | `flipAxis` only |
| `polar-line-chart` | `xAxisProp` (angle), `valueProp` (radius) | `seriesProp`, `smooth` (bool), `areaStyle` (bool), `stack` (bool) | None |
| `polar-scatter-chart` | `xAxisProp` (angle), `yAxisProp` (radius) | `seriesProp`, `sizeProp`, `showLegend`, `legendPosition`, `legendOrient`, `height` | VisualMap |
| `parallel-chart` | `xProp` (comma-separated property IDs) | `seriesProp`, `smooth` (bool), `layout` (`horizontal` \| `vertical`), `lineWidth` (number), `lineOpacity` (number) | None |
| `word-cloud-chart` | `xAxisProp` (word), `yAxisProp` (weight) | `shape` (`circle` \| `cardioid` \| `diamond` \| `triangle-forward` \| `triangle` \| `pentagon` \| `star`), `gridSize` (number), `sizeRangeMin` (number), `sizeRangeMax` (number), `rotationRangeMin` (number), `rotationRangeMax` (number), `rotationStep` (number) | None |

## Note frontmatter shapes & `.base` examples

### `pie-chart` (donut) & `rose-chart`

```yaml
views:
  - type: pie-chart
    name: Sales by region (donut)
    xAxisProp: note.Region
    yAxisProp: note.Revenue
    showLegend: true
    innerRadius: "40%"
    outerRadius: "70%"
    padAngle: 5
    borderRadius: 8
```

```yaml
views:
  - type: rose-chart
    name: Department spend (area)
    xAxisProp: note.Department
    yAxisProp: note.Spend
    showLegend: true
    roseType: "area"
    padAngle: 2
    borderRadius: 4
```

### `gauge-chart`

Note that `gauge-chart` binds the metric to `yAxisProp` (not `valueProp`) and aggregates across all matching notes:

```yaml
views:
  - type: gauge-chart
    name: Daily step goal (average)
    yAxisProp: note.Steps
    aggregation: "avg"
    minVal: 0
    maxVal: 12000
    colorBands: "5000:#fd666d,9000:#fac858,12000:#91cc75"
```

### `radar-chart` & `parallel-chart` (multi-metric notes)

Each note represents one entity with multiple numeric metric properties:

```yaml
---
Name: Gandalf
Class: Bard
Strength: 17
Dexterity: 6
Constitution: 16
Intelligence: 15
Wisdom: 4
Charisma: 16
---
```

- `radar-chart` uses `xAxisProp` for the entity/indicator label and `metricProps` (comma-separated property IDs) for the radar spokes:

```yaml
views:
  - type: radar-chart
    name: Character stats radar
    xAxisProp: note.Name
    metricProps: note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma
    shape: "circle"
    areaStyle: true
    showLegend: true
```

- `parallel-chart` uses `xProp` (note: **not** `xAxisProp`) for the comma-separated dimension property IDs:

```yaml
views:
  - type: parallel-chart
    name: Character stats (parallel)
    xProp: note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma
    seriesProp: note.Class
    smooth: true
    showLegend: true
```
