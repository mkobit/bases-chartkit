# Bases Chart Kit example vault

This vault demonstrates every chart type supported by Bases Chart Kit. Each folder is a self-contained example: the chart type's `.base` file(s) plus the backing notes they read from.

Browse every example `.base` file interactively:

```base
filters:
  and:
    - file.ext == "base"
properties:
  file.folder:
    displayName: Chart type
views:
  - type: cards
    name: Chart types (cards)
    order:
      - file.name
      - file.folder
  - type: list
    name: Chart types (list)
    order:
      - file.name
      - file.folder
```

## Chart types

- **[[area/Basic.base|area]]** — Monthly revenue by region -- demonstrates a multi-series area chart, unstacked and stacked. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=area-basic))
- **[[bar/Basic.base|bar]]** — Department spend, ranked -- demonstrates a basic bar chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-simple))
- **[[boxplot/Basic.base|boxplot]]** — Product score distribution -- demonstrates a boxplot chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=boxplot-multi))
- **[[bubble/Basic.base|bubble]]** — Effort, value, and budget of projects -- demonstrates a bubble chart with size-encoded points. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bubble-gradient))
- **[[bullet/Basic.base|bullet]]** — KPI metrics against targets and range bands -- demonstrates a bullet chart.
- **[[calendar/Basic.base|calendar]]** — Daily mood journal (1..5) -- demonstrates a calendar chart mapping a full year of daily values onto a sequential ramp. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=calendar-heatmap))
- **[[candlestick/Basic.base|candlestick]]** — AAPL stock analysis -- demonstrates a candlestick chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=candlestick-simple))
- **[[chord/Basic.base|chord]]** — Support ticket handoffs between teams -- demonstrates a chord chart with flows in both directions. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=chord-simple))
- **[[effect-scatter/Basic.base|effect-scatter]]** — GDP vs life expectancy by continent -- demonstrates an effect-scatter chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-effect))
- **[[funnel/Basic.base|funnel]]** — User journey funnel -- demonstrates a funnel chart with decreasing stage values. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=funnel))
- **[[gantt/Basic.base|gantt]]** — Product delivery timeline -- each deliverable runs through Plan/Develop/Test/Release phases, demonstrating a multi-color phased gantt chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-gantt-flight))
- **[[gauge/Basic.base|gauge]]** — Health log metrics -- demonstrates gauge charts with different aggregations and color bands. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge))
- **[[graph/Basic.base|graph]]** — Network topology across architectural tiers -- demonstrates a force-directed graph chart with categorized nodes and weighted edges. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=graph-simple))
- **[[heatmap/Basic.base|heatmap]]** — Server load heatmap -- demonstrates a heatmap chart over a day x hour activity grid. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=heatmap-cartesian))
- **[[histogram/Basic.base|histogram]]** — Request latency, grouped in ranges -- demonstrates a histogram chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-histogram))
- **[[line/Basic.base|line]]** — Daily revenue trend -- demonstrates a basic line chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-simple))
- **[[lines/Basic.base|lines]]** — Delivery routes from two depots -- demonstrates a lines chart with start and end coordinates. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=lines-airline))
- **[[map/Basic.base|map]]** — Chicago landmarks by event count -- demonstrates a map chart over a real GeoJSON asset. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=map-usa))
- **[[parallel/Basic.base|parallel]]** — Character attribute comparison grouped by class -- demonstrates a parallel-coordinates chart, reusing radarChartArbitrary. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=parallel-simple))
- **[[pareto/Basic.base|pareto]]** — Support tickets by cause, most frequent first, with the cumulative percentage -- demonstrates a pareto chart.
- **[[pictorial-bar/Basic.base|pictorial-bar]]** — Department spend, ranked -- demonstrates a pictorial bar chart with a custom symbol. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pictorialBar-vehicle))
- **[[pie/Basic.base|pie]]** — Sales by region -- demonstrates a basic pie chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-simple))
- **[[polar-line/Basic.base|polar-line]]** — Server load across time-of-day buckets -- demonstrates a polar-line chart over a time x server cross-product. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-polar))
- **[[polar-scatter/Basic.base|polar-scatter]]** — GDP vs life expectancy by continent, sized by population -- demonstrates a polar-scatter chart with a normalized sizeProp. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-polar-punchCard))
- **[[radar/Basic.base|radar]]** — Character attribute comparison -- demonstrates a radar chart with multiple series. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=radar))
- **[[radial-bar/Basic.base|radial-bar]]** — Department spend, ranked -- demonstrates a radial bar chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-polar-real-estate))
- **[[rose/Basic.base|rose]]** — Department spend, ranked -- demonstrates a rose chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-roseType-simple))
- **[[sankey/Basic.base|sankey]]** — Website visits from source to result -- demonstrates a sankey chart. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=sankey-simple))
- **[[scatter/Basic.base|scatter]]** — GDP vs life expectancy by continent -- demonstrates a scatter chart with a categorical series. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-simple))
- **[[stacked-bar/Basic.base|stacked-bar]]** — Quarterly revenue by region -- demonstrates a stacked bar chart with multiple series. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-stack))
- **[[sunburst/Basic.base|sunburst]]** — Hours for each task of a website project -- demonstrates a sunburst chart with slash-delimited paths. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=sunburst-simple))
- **[[theme-river/Basic.base|theme-river]]** — News topic mentions over a month -- demonstrates a theme river chart over a date x topic cross-product. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=themeRiver-basic))
- **[[tree/Basic.base|tree]]** — Work breakdown of a website project -- demonstrates a tree chart with slash-delimited paths. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=tree-basic))
- **[[treemap/Basic.base|treemap]]** — Org headcount by division -- demonstrates a treemap over multi-root, slash-delimited hierarchical path data with area-proportional leaves. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=treemap-simple))
- **[[waterfall/Basic.base|waterfall]]** — Budget waterfall -- demonstrates a waterfall chart with connector lines and absolute-total bars. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-waterfall))

## Gallery examples

- **[[gallery/air-quality-bands/air-quality-bands.base|Air quality bands]]** — Weekly air quality values with severity bands, matching limit lines, and zoom. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-aqi))
- **[[gallery/collection-by-genre/collection-by-genre.base|Collection by genre]]** — A pie chart with long genre labels and a scrollable vertical legend. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-legend))
- **[[gallery/daily-reading/daily-reading.base|Daily reading time]]** — Daily reading time with a touch handle for the tooltip and a zoomable time axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-tooltip-touch))
- **[[gallery/habit-correlation/habit-correlation.base|Habit correlation]]** — A triangular correlation matrix for everyday habits, with a diverging scale centered on zero. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=matrix-correlation-heatmap))
- **[[gallery/library-visits/library-visits.base|Library visits by district]]** — Library visits by district on a local region file, with one district that has no note. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=map-usa))
- **[[gallery/monthly-costs/monthly-costs.base|Monthly costs and budget variance]]** — Monthly costs as stacked bars, with the budget variance as a line on a second axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=mix-line-bar))
- **[[gallery/price-and-volume/price-and-volume.base|Price and trade volume]]** — Daily price candlesticks and trade volume on separate grids with synchronized zoom and crosshair. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=candlestick-touch))
- **[[gallery/project-topic-links/project-topic-links.base|Project and topic links]]** — Project and topic links in a dense graph with overlapping labels hidden. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=graph-label-overlap))
- **[[gallery/reading-by-format/reading-by-format.base|Reading by format]]** — Two filtered series from one Bases query, written as a custom ECharts option. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-filter))
- **[[gallery/room-temperature-limits/room-temperature-limits.base|Room temperature limits]]** — Daily indoor temperatures with labeled minimum, maximum, and comfort threshold. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-marker))
- **[[gallery/scheduled-hours/scheduled-hours.base|Changes to scheduled hours]]** — Weekly changes to scheduled hours as a horizontal stack with positive and negative series. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-negative2))
- **[[gallery/sleep-and-exercise-matrix/sleep-and-exercise-matrix.base|Sleep and exercise matrix]]** — A 2 by 2 scatter matrix compares sleep, exercise, mood, and resting pulse. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=dataset-encode1))
- **[[gallery/spending-by-year/spending-by-year.base|Spending by year]]** — Four small pie charts compare household spending categories by year. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-multiple-pie))
- **[[gallery/storage-by-folder/storage-by-folder.base|Storage by folder]]** — Storage by folder with a readable header above each group of child files. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=treemap-show-parent))
- **[[gallery/tasks-by-effort-and-score/tasks-by-effort-and-score.base|Tasks by effort and score]]** — Task effort controls horizontal bar length, while the score controls its continuous blue color. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=dataset-encode0))
- **[[gallery/visits-between-districts/visits-between-districts.base|Visits between districts]]** — Visits in both directions between the districts of a town in one day. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=chord-simple))
- **[[gallery/work-requests-by-stage/work-requests-by-stage.base|Work requests by stage]]** — Work request flow through four stages, with a distinct node style for each stage. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=sankey-levels))
