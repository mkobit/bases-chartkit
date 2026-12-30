# Chart Types Reference

This document provides a reference for every chart type supported by the plugin, along with a minimal sample `.base` configuration for each.

## area
![area example](images/chart-types/area-basic--sales-by-region-area.webp)
Displays quantitative data over an interval, similar to a line chart but with the area beneath the line filled in to emphasize magnitude.
Set `seriesProp` to split into one area per series; enable `stack` to stack those series into a cumulative band.
Bases formulas defined under the top-level `formulas` block can be bound to axes via `formula.<name>`.
```yaml
properties:
  note.Date:
    displayName: Date
  note.Region:
    displayName: Region
  note.Revenue:
    displayName: Revenue
formulas:
  FormattedDate: 'Date.format("MMMM DD, YYYY")'
views:
  - type: area-chart
    name: Sales by region (area)
    xAxisProp: note.Date
    yAxisProp: note.Revenue
    seriesProp: note.Region
  - type: area-chart
    name: Sales by region (stacked area)
    xAxisProp: note.Date
    yAxisProp: note.Revenue
    seriesProp: note.Region
    stack: true
  - type: area-chart
    name: Sales by region (formatted dates)
    xAxisProp: formula.FormattedDate
    yAxisProp: note.Revenue
    seriesProp: note.Region
```

## bar
![bar example](images/chart-types/bar-basic--department-spend.webp)
Displays categorical data with rectangular bars with heights or lengths proportional to the values that they represent.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: bar-chart
    name: Bar Chart Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## boxplot
![boxplot example](images/chart-types/boxplot-basic--product-score-distribution.webp)
Displays a statistical summary of numerical data through their quartiles, highlighting the median, upper and lower quartiles, and outliers.
```yaml
properties:
  note.Subject:
    displayName: Subject
  note.Score:
    displayName: Score
views:
  - type: boxplot-chart
    name: Boxplot Sample
    xAxisProp: note.Subject
    yAxisProp: note.Score
```

## bubble
![bubble example](images/chart-types/bubble-basic--project-effort-and-value-bubble.webp)
Displays three dimensions of data, where each entity with its triplet (v1, v2, v3) is plotted as a disk that expresses two of the values through the disk's xy location and the third through its size.
```yaml
properties:
  note.X:
    displayName: X Value
  note.Y:
    displayName: Y Value
  note.Size:
    displayName: Size
views:
  - type: bubble-chart
    name: Bubble Chart Sample
    xAxisProp: note.X
    yAxisProp: note.Y
    sizeProp: note.Size
```

## bullet
![bullet example](images/chart-types/bullet-basic--kpi-bullet-chart.webp)
Displays performance data in a rich horizontal bar, often comparing a primary measure to one or more other measures to enrich its meaning.
```yaml
properties:
  note.Metric:
    displayName: Metric
  note.Value:
    displayName: Value
views:
  - type: bullet-chart
    name: Bullet Chart Sample
    xAxisProp: note.Metric
    valueProp: note.Value
```

## calendar
![calendar example](images/chart-types/calendar-basic--mood-calendar.webp)
Displays data activity or events over the course of a calendar year or month, using color intensity to represent values.
```yaml
properties:
  note.Date:
    displayName: Date
  note.Value:
    displayName: Value
views:
  - type: calendar-chart
    name: Calendar Sample
    xAxisProp: note.Date
    valueProp: note.Value
```

## candlestick
![candlestick example](images/chart-types/candlestick-basic--aapl-stock-analysis.webp)
Displays the high, low, open, and close prices of a security or derivative over a specific period, commonly used in financial analysis.
```yaml
properties:
  note.Date:
    displayName: Date
  note.Open:
    displayName: Open Price
  note.Close:
    displayName: Close Price
  note.Low:
    displayName: Low Price
  note.High:
    displayName: High Price
views:
  - type: candlestick-chart
    name: Candlestick Sample
    xAxisProp: note.Date
    openProp: note.Open
    closeProp: note.Close
    lowProp: note.Low
    highProp: note.High
```

## chord
![chord example](images/chart-types/chord-basic--support-ticket-handoffs-chord.webp)
Displays flows between groups on a ring, including flows in both directions between the same two groups.
Each note is one flow. A flow without a numeric value counts as `1`, and negative values are not shown.
```yaml
properties:
  note.From:
    displayName: From
  note.To:
    displayName: To
  note.Tickets:
    displayName: Tickets
views:
  - type: chord-chart
    name: Chord Chart Sample
    sourceProp: note.From
    targetProp: note.To
    valueProp: note.Tickets
```

## combo
![combo example](images/chart-types/gallery-monthly-costs--monthly-costs-and-budget-variance.webp)

Shows a primary bar or line series (`primaryType`: `bar` or `line`, with optional `seriesProp` and `primaryStack`) together with an optional overlay series (`overlayProp`, with `overlayType`: `line`, `bar`, or `scatter`).
Set `overlayDualAxis` to `true` (default) to plot the overlay on a secondary right Y-axis, and use `overlayYAxisLabel`, `overlayYAxisFormat`, `smooth`, or `showSymbol` to customize its appearance.
```yaml
properties:
  note.Month:
    displayName: Month
  note.Revenue:
    displayName: Revenue
  note.Margin:
    displayName: Margin
  note.Region:
    displayName: Region
views:
  - type: combo-chart
    name: Revenue and margin combo
    xAxisProp: note.Month
    yAxisProp: note.Revenue
    seriesProp: note.Region
    primaryType: bar
    primaryStack: true
    overlayProp: note.Margin
    overlayType: line
    overlayDualAxis: true
    overlayYAxisLabel: Margin (%)
    overlayYAxisFormat: '%'
```

## echarts
![echarts example](images/chart-types/gallery-sleep-and-exercise-matrix--sleep-and-exercise-matrix.webp)

Renders a custom Apache ECharts option written as YAML in `echartsOption`.
Include a `dataset` entry with `id: bases` so the plugin injects the active Bases query rows (`dimensions`, `source`, and per-row `_file` for note interactivity).
Dates in the dataset are numbers (epoch milliseconds). A date without a time zone is local time, the same as date strings in `echartsOption`. Do not set `useUTC`.
Also supports `theme` and `height`.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: echarts
    name: Custom ECharts bar
    echartsOption: |
      dataset:
        id: bases
      tooltip:
        trigger: axis
      xAxis:
        type: category
      yAxis:
        type: value
      series:
        - type: bar
          encode:
            x: note.Category
            y: note.Value
```

### Dataset transforms

ECharts has the `filter`, `sort`, and `boxplot` dataset transforms.
Chart Kit adds these transforms, which use the property IDs of the Bases dataset:

| Type | Settings | Result columns |
| --- | --- | --- |
| `chartkit:regression` | `x`, `y`, `method` (`linear`, `polynomial`, `exponential`, `logarithmic`), `order` (for `polynomial`, 2 by default) | The `x` and `y` properties, and `Formula` on the last row |
| `chartkit:histogram` | `value`, `binWidth`, `min`, `max` | `Start`, `End`, `Middle`, `Range`, `Count` |
| `chartkit:hexbin` | `x`, `y`, `width` and `height` (the size of one cell on each axis) | The `x` and `y` properties (the center of a cell), and `Count` |
| `chartkit:clusters` | `values` (a list of properties), `count` | All the columns of the dataset, and `Cluster` (from 1) |
| `chartkit:aggregate` | `groupBy`, `columns` (a list of `name`, `value`, and `method`) | The `groupBy` property and one column for each `name` |

The `method` of an aggregate column is `count`, `sum`, `average`, `min`, `Q1`, `median`, `Q3`, or `max`.
A transform ignores notes that do not have a number in the property.

Put the transform in a second dataset, because the `bases` entry cannot have a transform:

```yaml
dataset:
  - id: bases
  - id: trend
    fromDatasetId: bases
    transform:
      type: chartkit:regression
      config:
        x: note.Distance
        y: note.Duration
xAxis: {}
yAxis: {}
series:
  - type: scatter
    datasetId: bases
    encode: { x: note.Distance, y: note.Duration }
  - type: line
    datasetId: trend
    encode: { x: note.Distance, y: note.Duration }
```

### Custom series

A `custom` series needs a `renderItem` function, and a view cannot contain a function.
Chart Kit has these renderers, which you use by name:

| `renderItem` | Shape | `encode` | `itemPayload` |
| --- | --- | --- | --- |
| `chartkit:errorBar` | A line with a cap at each end | Two properties for `y` or for `x` | `capWidth` |
| `chartkit:rect` | A block from start to end, or in its category | One or two properties for `x` and for `y`, `text` for the label | `bandWidth` (0 to 1), `radius`, `opacity` |
| `chartkit:ohlc` | A price bar | `x`, and open, close, lowest, highest for `y` | `tickWidth`, `upColor`, `downColor` |
| `chartkit:sector` | A cell on polar category axes | `radius`, `angle` | `opacity` |
| `chartkit:arrow` | An arrow (0 is up, 90 is to the right) | `x`, `y`, `angle` | `size`, `opacity` |
| `chartkit:hexagon` | A cell of `chartkit:hexbin` | `x`, `y` | `width`, `height`, `opacity` |

```yaml
dataset:
  id: bases
xAxis:
  type: category
yAxis: {}
series:
  - type: custom
    renderItem: chartkit:errorBar
    encode: { x: note.Plot, y: [note.Low, note.High] }
```

### Maps

A `geo` component or a `map` series can use a GeoJSON or SVG file from the vault.
Write the path of the file as the name of the map:

```yaml
dataset:
  id: bases
geo:
  map: Maps/floor-plan.svg
series:
  - type: scatter
    coordinateSystem: geo
    encode: { lng: note.X, lat: note.Y }
```

For an SVG file, the positions are in the units of the file.

## effectScatter
![effectScatter example](images/chart-types/effect-scatter-basic--gdp-vs-life-expectancy-effect-scatter.webp)
Displays a scatter plot with a ripple effect animation on the data points, useful for drawing attention to specific map coordinates or values.
```yaml
properties:
  note.X:
    displayName: X Value
  note.Y:
    displayName: Y Value
views:
  - type: effect-scatter-chart
    name: Effect Scatter Sample
    xAxisProp: note.X
    yAxisProp: note.Y
```

## funnel
![funnel example](images/chart-types/funnel-basic--user-journey-funnel.webp)
Displays the progressive reduction of data as it passes from one phase to another, resembling a funnel shape.
```yaml
properties:
  note.Stage:
    displayName: Stage
  note.Value:
    displayName: Value
views:
  - type: funnel-chart
    name: Funnel Chart Sample
    xAxisProp: note.Stage
    yAxisProp: note.Value
```

## gantt
![gantt example](images/chart-types/gantt-basic--delivery-timeline-by-phase.webp)
Displays a project schedule, showing the start and finish dates of various elements or tasks within a project.
```yaml
properties:
  note.Task:
    displayName: Task
  note.Start:
    displayName: Start Date
  note.End:
    displayName: End Date
views:
  - type: gantt-chart
    name: Gantt Chart Sample
    taskProp: note.Task
    startProp: note.Start
    endProp: note.End
```

## gauge
![gauge example](images/chart-types/gauge-basic--daily-step-goal-average.webp)
Displays a single value within a given quantitative context, resembling a speedometer or dial.
```yaml
properties:
  note.Value:
    displayName: Value
views:
  - type: gauge-chart
    name: Gauge Chart Sample
    yAxisProp: note.Value
```

## graph
![graph example](images/chart-types/graph-basic--network-topology-graph.webp)
Displays relationships or connections between different entities using nodes and edges.
```yaml
properties:
  note.Source:
    displayName: Source Node
  note.Target:
    displayName: Target Node
views:
  - type: graph-chart
    name: Graph Sample
    sourceProp: note.Source
    targetProp: note.Target
```

## heatmap
![heatmap example](images/chart-types/heatmap-basic--server-load-heatmap.webp)
Displays data values represented as colors in a two-dimensional grid or matrix.
```yaml
properties:
  note.X:
    displayName: X Category
  note.Y:
    displayName: Y Category
  note.Value:
    displayName: Value
views:
  - type: heatmap-chart
    name: Heatmap Sample
    xAxisProp: note.X
    yAxisProp: note.Y
    valueProp: note.Value
```

## histogram
![histogram example](images/chart-types/histogram-basic--request-latency.webp)
Displays the frequency distribution of continuous data by dividing the data into bins and counting the number of observations in each bin.
```yaml
properties:
  note.Value:
    displayName: Value
views:
  - type: histogram-chart
    name: Histogram Sample
    valueProp: note.Value
```

## line
![line example](images/chart-types/line-basic--revenue-trend.webp)
Displays information as a series of data points connected by straight line segments, ideal for showing trends over time.
```yaml
properties:
  note.Date:
    displayName: Date
  note.Value:
    displayName: Value
views:
  - type: line-chart
    name: Line Chart Sample
    xAxisProp: note.Date
    yAxisProp: note.Value
```

## lines
![lines example](images/chart-types/lines-basic--route-lines.webp)
Displays multiple lines mapping paths, routes, or connections between geographical or abstract coordinates.
```yaml
properties:
  note.StartX:
    displayName: Start X
  note.StartY:
    displayName: Start Y
  note.EndX:
    displayName: End X
  note.EndY:
    displayName: End Y
views:
  - type: lines-chart
    name: Lines Chart Sample
    xAxisProp: note.StartX
    yAxisProp: note.StartY
    end_x_prop: note.EndX
    end_y_prop: note.EndY
```

## map
![map example](images/chart-types/map-basic--chicago-landmarks-by-event-count.webp)
Displays data points or regions on a geographic map, often using colors or markers to represent values.
```yaml
properties:
  note.Region:
    displayName: Region
  note.Value:
    displayName: Value
views:
  - type: map-chart
    name: Map Chart Sample
    mapFile: assets/world.geojson
    regionProp: note.Region
    valueProp: note.Value
```

`mapFile` is a GeoJSON file or an SVG file in the vault, such as a floor plan.
In an SVG file, each shape with a `name` attribute is a region.

## parallel
![parallel example](images/chart-types/parallel-basic--character-stats-parallel.webp)
Displays multivariate data by drawing multiple parallel axes and representing each data point as a line passing through the axes.
```yaml
properties:
  note.Metric1:
    displayName: Metric 1
  note.Metric2:
    displayName: Metric 2
  note.Metric3:
    displayName: Metric 3
views:
  - type: parallel-chart
    name: Parallel Coordinates Sample
    xProp: note.Metric1, note.Metric2, note.Metric3
```

## pareto
![pareto example](images/chart-types/pareto-basic--support-ticket-causes-pareto.webp)
Displays both individual values represented by bars in descending order, and the cumulative total represented by a line.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: pareto-chart
    name: Pareto Chart Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## pictorialBar
![pictorialBar example](images/chart-types/pictorial-bar-basic--department-spend-pictorial-bar.webp)
Displays a bar chart where the bars are composed of customized icons or images rather than simple rectangles.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: pictorial-bar-chart
    name: Pictorial Bar Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## pie
![pie example](images/chart-types/pie-basic--sales-by-region-pie.webp)
Displays data as a circular graphic divided into slices to illustrate numerical proportion.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: pie-chart
    name: Pie Chart Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## polarLine
![polarLine example](images/chart-types/polar-line-basic--server-load-polar-line.webp)
Displays a line chart plotted on a polar coordinate system, connecting data points around a central hub.
```yaml
properties:
  note.Angle:
    displayName: Angle
  note.Value:
    displayName: Value
views:
  - type: polar-line-chart
    name: Polar Line Sample
    xAxisProp: note.Angle
    valueProp: note.Value
```

## polarScatter
![polarScatter example](images/chart-types/polar-scatter-basic--gdp-vs-life-expectancy-polar-scatter.webp)
Displays a scatter plot mapped onto a polar coordinate system.
```yaml
properties:
  note.Angle:
    displayName: Angle
  note.Distance:
    displayName: Distance
views:
  - type: polar-scatter-chart
    name: Polar Scatter Sample
    xAxisProp: note.Angle
    yAxisProp: note.Distance
```

## radar
![radar example](images/chart-types/radar-basic--character-stats-radar.webp)
Displays multivariate data in the form of a two-dimensional chart of three or more quantitative variables represented on axes starting from the same point.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Metric1:
    displayName: Metric 1
  note.Metric2:
    displayName: Metric 2
views:
  - type: radar-chart
    name: Radar Chart Sample
    xAxisProp: note.Category
    metricProps: note.Metric1, note.Metric2
```

## radialBar
![radialBar example](images/chart-types/radial-bar-basic--department-spend-radial-bar.webp)
Displays a bar chart in a circular form, with bars extending outward from the center, functioning similarly to a standard bar chart but in a polar system.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: radial-bar-chart
    name: Radial Bar Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## rose
![rose example](images/chart-types/rose-basic--department-spend-rose.webp)
Displays data using a Nightingale rose chart (or polar area chart), where each category is represented by a sector with a radius proportional to the value.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: rose-chart
    name: Rose Chart Sample
    xAxisProp: note.Category
    yAxisProp: note.Value
```

## sankey
![sankey example](images/chart-types/sankey-basic--user-funnel-flow-sankey.webp)
Displays flow quantities proportionally, showing transfers or distribution between different nodes or stages.
```yaml
properties:
  note.Source:
    displayName: Source
  note.Target:
    displayName: Target
  note.Value:
    displayName: Value
views:
  - type: sankey-chart
    name: Sankey Chart Sample
    xAxisProp: note.Source
    yAxisProp: note.Target
    valueProp: note.Value
```

## scatter
![scatter example](images/chart-types/scatter-basic--gdp-vs-life-expectancy.webp)
Displays values for typically two variables for a set of data as a collection of points, revealing correlations or clusters.
```yaml
properties:
  note.X:
    displayName: X Value
  note.Y:
    displayName: Y Value
views:
  - type: scatter-chart
    name: Scatter Chart Sample
    xAxisProp: note.X
    yAxisProp: note.Y
```

## stackedBar
![stackedBar example](images/chart-types/stacked-bar-basic--revenue-by-quarter-stacked.webp)
Displays categorical data as stacked segments within each bar, useful for comparing totals and part-to-whole relationships across series.
```yaml
properties:
  note.Quarter:
    displayName: Quarter
  note.Revenue:
    displayName: Revenue
  note.Region:
    displayName: Region
views:
  - type: stacked-bar-chart
    name: Stacked Bar Chart Sample
    xAxisProp: note.Quarter
    yAxisProp: note.Revenue
    seriesProp: note.Region
```

## sunburst
![sunburst example](images/chart-types/sunburst-basic--project-tasks-sunburst.webp)
Displays hierarchical data as a series of concentric rings, where each ring corresponds to a level in the hierarchy.
```yaml
properties:
  note.Path:
    displayName: Path
  note.Value:
    displayName: Value
views:
  - type: sunburst-chart
    name: Sunburst Chart Sample
    xAxisProp: note.Path
    valueProp: note.Value
```

## themeRiver
![themeRiver example](images/chart-types/theme-river-basic--news-topics-river.webp)
Displays changes in different categories over time as a flowing river of varying widths, also known as a streamgraph.
```yaml
properties:
  note.Date:
    displayName: Date
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: theme-river-chart
    name: Theme River Sample
    xAxisProp: note.Date
    valueProp: note.Value
    seriesProp: note.Category
```

## tree
![tree example](images/chart-types/tree-basic--project-tasks-tree.webp)
Displays hierarchical data in a standard node-link tree structure, illustrating parent-child relationships.
```yaml
properties:
  note.Path:
    displayName: Path
views:
  - type: tree-chart
    name: Tree Chart Sample
    xAxisProp: note.Path
```

## treemap
![treemap example](images/chart-types/treemap-basic--org-headcount-treemap.webp)
Displays hierarchical data as a set of nested rectangles, where the area of each rectangle is proportional to its value.
```yaml
properties:
  note.Category:
    displayName: Category
  note.Value:
    displayName: Value
views:
  - type: treemap-chart
    name: Treemap Sample
    xAxisProp: note.Category
    valueProp: note.Value
```

## waterfall
![waterfall example](images/chart-types/waterfall-basic--budget-waterfall.webp)
Displays how an initial value is affected by a series of intermediate positive or negative values, useful for financial analysis. Dashed connector lines link consecutive bars at their shared running-sum boundary. Set `totalProp` to a boolean property to mark rows as absolute totals (e.g. an opening or closing balance): those bars are drawn from zero and reset the running sum instead of stacking on the accumulated deltas.
```yaml
properties:
  note.Step:
    displayName: Step
  note.Change:
    displayName: Change
  note.IsTotal:
    displayName: Is Total
views:
  - type: waterfall-chart
    name: Budget waterfall
    xAxisProp: note.Step
    yAxisProp: note.Change
    totalProp: note.IsTotal
```

## Screenshot verification
Screenshots in `images/chart-types/` are generated from example vault views with `bun run docs:screenshots`.
Review all changed chart images visually before you commit.
See [Screenshot review](../AGENTS.md#screenshot-review) in `AGENTS.md` for guidelines and pixel comparison steps.
