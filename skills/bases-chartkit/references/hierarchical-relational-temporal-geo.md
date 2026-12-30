# Hierarchical, relational, temporal & geo charts

Use this reference for tree, treemap, sunburst, graph, sankey, lines, gantt, calendar, theme river, and map charts.

See [shared-options-and-overrides.md](shared-options-and-overrides.md) for common, `visualMap*`, and formatter details.

## View type & config key matrix

| `type` | Required property keys | Optional / chart-specific keys | VisualMap |
| :--- | :--- | :--- | :--- |
| `tree-chart` | `xAxisProp` (slash-delimited path) | Common options (no `yAxisProp`, `seriesProp`, or legend options) | No |
| `treemap-chart` | `xAxisProp` (slash-delimited path), `valueProp` | `theme`, `height`, `title`, `description`, `echartsOption` | No |
| `sunburst-chart` | `xAxisProp` (slash-delimited path) | `valueProp`, common options (no `yAxisProp`, `seriesProp`, or legend options) | No |
| `graph-chart` | `sourceProp`, `targetProp` | `valueProp` (edge weight), `categoryProp` (node group), common options | No |
| `sankey-chart` | `xAxisProp` (source), `yAxisProp` (target) | `valueProp` (flow weight, defaults to `1`), common options (no `seriesProp` or legend options) | No |
| `chord-chart` | `sourceProp`, `targetProp` | `valueProp` (flow size, defaults to `1`), common options | No |
| `lines-chart` | `xAxisProp` (start X), `yAxisProp` (start Y), `end_x_prop` (end X), `end_y_prop` (end Y) | `seriesProp`, common options, axis options except `flipAxis` and `xAxisLabelRotate` | No |
| `gantt-chart` | `taskProp`, `startProp`, `endProp` | `seriesProp` (group/swimlane), `xAxisFormat` (time axis), common options (no `xAxisProp`/`yAxisProp`) | No |
| `calendar-chart` | `xAxisProp` (date) | `valueProp`, common options (no `yAxisProp`, `seriesProp`, or legend options) | Yes |
| `theme-river-chart` | `xAxisProp` (date), `valueProp` | `seriesProp` (category/theme), `flipAxis` (time from top to bottom), common options (no `yAxisProp` or `valueFormat`) | No |
| `map-chart` | `mapFile` (vault-relative GeoJSON or SVG path), `regionProp` | `valueProp`, common options (no `xAxisProp`/`yAxisProp`/`seriesProp`) | Yes |

## Note frontmatter shapes & `.base` examples

### Hierarchical (`tree-chart`, `treemap-chart`, `sunburst-chart`)

Each note represents a node (or leaf) with a **slash-delimited** hierarchy path in `xAxisProp`:

```yaml
---
Path: "Engineering/Frontend/Web Platform"
Value: 14
---
```

```yaml
views:
  - type: treemap-chart
    name: Org headcount treemap
    xAxisProp: note.Path
    valueProp: note.Value
```

### Relational (`graph-chart`, `sankey-chart`, `chord-chart`, `lines-chart`)

Each note represents **one directed edge or route** (not one node):

- `graph-chart` uses `sourceProp` and `targetProp` (plus optional `valueProp` and `categoryProp`):

```yaml
---
Source: Edge Router
Target: WAF Gateway
Amount: 425
Zone: Edge & Security
---
```

```yaml
views:
  - type: graph-chart
    name: Network topology
    sourceProp: note.Source
    targetProp: note.Target
    valueProp: note.Amount
    categoryProp: note.Zone
    showLegend: true
```

- `chord-chart` uses `sourceProp`, `targetProp`, and an optional `valueProp`. Use it instead of `sankey-chart` when flows go in both directions, because it accepts cycles.
- `sankey-chart` uses `xAxisProp` (source) and `yAxisProp` (target) instead of `sourceProp`/`targetProp`. Self-loops (`source === target`) are dropped, and links must form a directed acyclic graph (cycles are rejected).

```yaml
views:
  - type: sankey-chart
    name: User funnel flow
    xAxisProp: note.Source
    yAxisProp: note.Target
    valueProp: note.Amount
```

- `lines-chart` uses snake_case `end_x_prop` and `end_y_prop` for destination coordinates:

```yaml
views:
  - type: lines-chart
    name: Route lines
    xAxisProp: note.StartX
    yAxisProp: note.StartY
    end_x_prop: note.EndX
    end_y_prop: note.EndY
    seriesProp: note.RouteType
```

### Temporal (`gantt-chart`, `calendar-chart`, `theme-river-chart`)

Use ISO `YYYY-MM-DD` dates in frontmatter:

```yaml
---
Task: User Authentication
Phase: Plan
Start: 2024-01-07
End: 2024-01-24
---
```

```yaml
views:
  - type: gantt-chart
    name: Delivery timeline by phase
    taskProp: note.Task
    startProp: note.Start
    endProp: note.End
    seriesProp: note.Phase
    showLegend: true
```

### Geographic (`map-chart`)

- `mapFile` must be a vault-relative path to a GeoJSON file (e.g. `"map/assets/chicago-landmarks.geo.json"`) or an SVG file. In an SVG file, each shape with a `name` attribute is a region.
- Values in `regionProp` must match each GeoJSON feature's `properties.name` (or ECharts registered feature name) for regions to shade and bind tooltips.

```yaml
views:
  - type: map-chart
    name: Landmarks by event count
    mapFile: "map/assets/chicago-landmarks.geo.json"
    regionProp: note.Landmark
    valueProp: note.EventCount
    visualMapType: continuous
    visualMapColor: "#ebedf0,#9be9a8,#40c463,#30a14e,#216e39"
```
