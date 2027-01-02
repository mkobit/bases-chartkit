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
- **[[gallery/air-quality-by-city/air-quality-by-city.base|Air quality by city]]** — Air quality in three cities. Size shows dust and lightness shows sulfur. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-aqi-color))
- **[[gallery/air-quality-sensors/air-quality-sensors.base|Air quality sensors]]** — Sensors at their position on an SVG floor plan, with a color for the air quality. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=geo-svg-scatter-simple))
- **[[gallery/applications-by-year/applications-by-year.base|Applications by year]]** — Two mirrored funnels compare the stages of two hiring years. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=funnel-align))
- **[[gallery/bike-comparison/bike-comparison.base|Bike comparison]]** — Test scores for four bikes. The legend shows one bike at a time. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=radar-aqi))
- **[[gallery/budget-lines/budget-lines.base|Budget lines]]** — Two budget years for many categories, with a zoom control on each axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=mix-zoom-on-value))
- **[[gallery/coffee-price-bars/coffee-price-bars.base|Coffee price bars]]** — Price bars with a tick on the left for the open price and on the right for the close price. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-ohlc))
- **[[gallery/coffee-tastings/coffee-tastings.base|Coffee tastings]]** — Coffee tasting values on parallel axes. The line color shows the final score. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=parallel-aqi))
- **[[gallery/collection-by-genre/collection-by-genre.base|Collection by genre]]** — A pie chart with long genre labels and a scrollable vertical legend. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-legend))
- **[[gallery/daily-reading/daily-reading.base|Daily reading time]]** — Daily reading time with a touch handle for the tooltip and a zoomable time axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-tooltip-touch))
- **[[gallery/delivery-time-by-courier/delivery-time-by-courier.base|Delivery time by courier]]** — Each delivery and the quartiles of each courier, in order of the median time. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-aggregate))
- **[[gallery/discount-by-order-size/discount-by-order-size.base|Discount by order size]]** — Each bar covers a range of order sizes, so the width and the height have a meaning. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-profit))
- **[[gallery/distance-race/distance-race.base|Distance race]]** — The total distance for each activity, drawn as an animated race of lines. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-race))
- **[[gallery/energy-by-region-timeline/energy-by-region-timeline.base|Energy by region timeline]]** — Solar and wind energy for each region, with a timeline that changes the year. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=mix-timeline-finance))
- **[[gallery/energy-sources-by-island/energy-sources-by-island.base|Energy sources by island]]** — A pie chart at the position of each island on a region map. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=map-iceland-pie))
- **[[gallery/focus-by-hour-and-day/focus-by-hour-and-day.base|Focus by hour and day]]** — A heat map on polar axes: the angle is the hour and each ring is a weekday. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-polar-heatmap))
- **[[gallery/food-and-mood/food-and-mood.base|Food and mood]]** — Links between food and mood. Color shows the direction, size shows the strength. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=matrix-correlation-scatter))
- **[[gallery/four-groups-one-trend/four-groups-one-trend.base|Four groups, one trend]]** — Four groups have the same trend line, but very different points. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-anscombe-quartet))
- **[[gallery/free-time-by-year/free-time-by-year.base|Free time by year]]** — Free time for each year on one radar. Later years have a darker line. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=radar2))
- **[[gallery/fuel-use-by-speed/fuel-use-by-speed.base|Fuel use by speed]]** — Fuel use has a lowest point at a medium speed, so the trend is a curve of order two. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-polynomial-regression))
- **[[gallery/garden-plan/garden-plan.base|Garden plan]]** — A garden plan as a tree, with straight connectors that have right angles. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=tree-polyline))
- **[[gallery/goal-rings/goal-rings.base|Goal rings]]** — Progress for each yearly goal as a ring with round ends. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=polar-roundCap))
- **[[gallery/grade-gauge/grade-gauge.base|Grade gauge]]** — A half-circle gauge showing the average course score across four colored grade bands. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-grade))
- **[[gallery/gradient-bars/gradient-bars.base|Gradient bars]]** — Monthly orders drawn as bars with a vertical color gradient, a light background track, and inside zoom. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-gradient))
- **[[gallery/greenhouse-climate/greenhouse-climate.base|Greenhouse climate]]** — Water, harvest, and temperature on three value axes with aligned ticks. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=multiple-y-axis))
- **[[gallery/habit-correlation/habit-correlation.base|Habit correlation]]** — A triangular correlation matrix for everyday habits, with a diverging scale centered on zero. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=matrix-correlation-heatmap))
- **[[gallery/habit-rings/habit-rings.base|Habit rings]]** — Progress for three habits as rings around one center. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-ring))
- **[[gallery/harvest-by-crop/harvest-by-crop.base|Harvest by crop]]** — Grouped harvest bars, with a vertical label for the value and crop in each bar. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-label-rotation))
- **[[gallery/hours-by-course/hours-by-course.base|Hours by course]]** — Study hours for each course and lesson. A darker segment has more hours. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=sunburst-visualMap))
- **[[gallery/library-visits/library-visits.base|Library visits by district]]** — Library visits by district on a local region file, with one district that has no note. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=map-usa))
- **[[gallery/market-stalls/market-stalls.base|Market stalls]]** — Stalls as circles on a map, and a color for the total sales of each quarter. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=geo-choropleth-scatter))
- **[[gallery/messages-by-hour/messages-by-hour.base|Messages by hour]]** — Messages for each work hour. A larger point shows more messages. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-single-axis))
- **[[gallery/monthly-costs/monthly-costs.base|Monthly costs and budget variance]]** — Monthly costs as stacked bars, with the budget variance as a line on a second axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=mix-line-bar))
- **[[gallery/noise-by-room/noise-by-room.base|Noise by room]]** — Noise for each room and hour, in four named color bands. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=heatmap-large-piecewise))
- **[[gallery/open-tickets-in-office-hours/open-tickets-in-office-hours.base|Open tickets in office hours]]** — Open tickets for each office hour. The time axis removes the nights. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=intraday-breaks-1))
- **[[gallery/outdoor-thermometer/outdoor-thermometer.base|Outdoor thermometer]]** — One temperature on two scales. A formula calculates the second unit. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-barometer))
- **[[gallery/oven-temperature/oven-temperature.base|Oven temperature]]** — The last oven reading as a thick arc, with the scale outside the arc. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-temperature))
- **[[gallery/page-load-steps/page-load-steps.base|Page load steps]]** — A flame graph: each block shows one step, and the steps below it are parts of it. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=flame-graph))
- **[[gallery/photos-by-place/photos-by-place.base|Photos by place]]** — Photos for each continent and country. Click a country to show its cities. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=treemap-drill-down))
- **[[gallery/planned-and-actual-hours/planned-and-actual-hours.base|Planned and actual hours]]** — Two stacks for each sprint compare the planned and the actual hours of each team. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-stack))
- **[[gallery/plant-size-distribution/plant-size-distribution.base|Plant size distribution]]** — Plant sizes with a histogram of the heights and a histogram of the widths. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-histogram))
- **[[gallery/practice-and-typing-speed/practice-and-typing-speed.base|Practice and typing speed]]** — Fast progress at the start and slow progress later, with a logarithmic trend. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-logarithmic-regression))
- **[[gallery/price-and-volume/price-and-volume.base|Price and trade volume]]** — Daily price candlesticks and trade volume on separate grids with synchronized zoom and crosshair. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=candlestick-touch))
- **[[gallery/price-averages/price-averages.base|Price averages]]** — Daily prices with two moving averages, the extreme prices, and a brush. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=candlestick-sh))
- **[[gallery/project-cost-forecast/project-cost-forecast.base|Project cost forecast]]** — A cost estimate for each week, with a band from the low to the high estimate. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=confidence-band))
- **[[gallery/project-topic-links/project-topic-links.base|Project and topic links]]** — Project and topic links in a dense graph with overlapping labels hidden. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=graph-label-overlap))
- **[[gallery/rain-and-river-flow/rain-and-river-flow.base|Rain and river flow]]** — Daily river flow as an area, with rainfall bars that hang from the top. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=area-rainfall))
- **[[gallery/rainfall-by-year/rainfall-by-year.base|Rainfall by year]]** — Monthly rainfall for two years. Each year has its own month axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=multiple-x-axis))
- **[[gallery/reaction-time-density/reaction-time-density.base|Reaction time density]]** — Many test results in hexagon cells, with a color for the number of results in each cell. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-hexbin))
- **[[gallery/reading-by-format/reading-by-format.base|Reading by format]]** — Two filtered series from one Bases query, written as a custom ECharts option. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-filter))
- **[[gallery/reading-goal/reading-goal.base|Reading goal]]** — Books in this year against a goal of 50, with a solid arc for the progress. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-progress))
- **[[gallery/release-confidence/release-confidence.base|Release confidence]]** — Three pointers on one dial, with a colored value label for each. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-multi-title))
- **[[gallery/rent-range-by-district/rent-range-by-district.base|Rent range by district]]** — The lowest, average, and highest rent of each district on a polar axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-polar-real-estate))
- **[[gallery/ride-distance-and-time/ride-distance-and-time.base|Ride distance and time]]** — Bike rides with a straight trend line and its formula. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-linear-regression))
- **[[gallery/room-bookings/room-bookings.base|Room bookings]]** — Bookings of each room on a time axis, with the name of the team in each block. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-profile))
- **[[gallery/room-temperature-limits/room-temperature-limits.base|Room temperature limits]]** — Daily indoor temperatures with labeled minimum, maximum, and comfort threshold. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-marker))
- **[[gallery/room-temperatures/room-temperatures.base|Room temperatures]]** — An SVG floor plan from the vault, with a color for the temperature of each room. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=geo-svg-map))
- **[[gallery/running-styles/running-styles.base|Running styles]]** — The view finds three groups of runs from the distance and the pace. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-clustering))
- **[[gallery/sales-by-region-tree/sales-by-region-tree.base|Sales by region tree]]** — Product sales for each city, with region and country headers above the cities. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=matrix-simple))
- **[[gallery/savings-growth/savings-growth.base|Savings growth]]** — A savings balance that grows by a percentage each month, with an exponential trend. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-exponential-regression))
- **[[gallery/scheduled-hours/scheduled-hours.base|Changes to scheduled hours]]** — Weekly changes to scheduled hours as a horizontal stack with positive and negative series. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-negative2))
- **[[gallery/seats-by-group/seats-by-group.base|Seats by group]]** — Council seats for each group in a half donut. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-half-donut))
- **[[gallery/sensor-accuracy/sensor-accuracy.base|Sensor accuracy]]** — Each sensor has an uncertainty in the temperature and in the humidity. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-error-scatter))
- **[[gallery/share-of-day/share-of-day.base|Share of day]]** — Bases formulas change logged hours into a percentage of each day. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-stack-normalization))
- **[[gallery/sleep-and-exercise-matrix/sleep-and-exercise-matrix.base|Sleep and exercise matrix]]** — A 2 by 2 scatter matrix compares sleep, exercise, mood, and resting pulse. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=dataset-encode1))
- **[[gallery/sleep-by-weekday/sleep-by-weekday.base|Sleep by weekday]]** — One point for each night, moved sideways so that equal values stay visible. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-jitter))
- **[[gallery/sorted-book-lengths/sorted-book-lengths.base|Sorted book lengths]]** — A dataset transform sorts the books by length, without a change to the notes. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-sort-bar))
- **[[gallery/spending-by-year/spending-by-year.base|Spending by year]]** — Four small pie charts compare household spending categories by year. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=data-transform-multiple-pie))
- **[[gallery/steps-by-weekday/steps-by-weekday.base|Steps by weekday]]** — Average steps for each weekday on a polar axis, with the value in each bar. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-polar-label-radial))
- **[[gallery/storage-by-folder/storage-by-folder.base|Storage by folder]]** — Storage by folder with a readable header above each group of child files. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=treemap-show-parent))
- **[[gallery/storage-by-library/storage-by-library.base|Storage by library]]** — Storage for each media library. Axis breaks keep the small bars visible. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-breaks-simple))
- **[[gallery/study-hours-by-language/study-hours-by-language.base|Study hours by language]]** — Study hours for each language as horizontal bars, with one bar for each year. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-y-category))
- **[[gallery/subscription-costs/subscription-costs.base|Subscription costs]]** — Yearly subscription costs, with the labels in two columns at the edges. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-alignTo))
- **[[gallery/sun-and-rain-days/sun-and-rain-days.base|Sun and rain days]]** — Sunny and rainy days for each month, with the average and the extreme values. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar1))
- **[[gallery/tasks-by-effort-and-score/tasks-by-effort-and-score.base|Tasks by effort and score]]** — Task effort controls horizontal bar length, while the score controls its continuous blue color. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=dataset-encode0))
- **[[gallery/team-handoffs/team-handoffs.base|Team handoffs]]** — Handoffs between teams, with the teams on a circle and curved links. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=graph-circular-layout))
- **[[gallery/theater-seats/theater-seats.base|Theater seats]]** — A seat plan from an SVG file, with the price of each seat and the sold seats. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=geo-seatmap-flight))
- **[[gallery/thermostat-schedule/thermostat-schedule.base|Thermostat schedule]]** — Target temperatures for each hour as stepped lines, one line for each room. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-step))
- **[[gallery/time-by-activity/time-by-activity.base|Time by activity]]** — Weekly hours for each activity as smooth stacked areas with gradient fills. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=area-stack-gradient))
- **[[gallery/time-off-groups/time-off-groups.base|Time off groups]]** — Days off for each group in an inner pie, and for each item in an outer ring. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-nest))
- **[[gallery/top-ride-speed/top-ride-speed.base|Top ride speed]]** — The highest speed of all rides on a half dial, with a small unit label. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=gauge-speed))
- **[[gallery/topic-ranking/topic-ranking.base|Topic ranking]]** — The monthly rank of each note topic, with rank 1 at the top. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bump-chart))
- **[[gallery/town-growth-timeline/town-growth-timeline.base|Town growth timeline]]** — Income, life expectancy, and population of six towns, with a year timeline. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-life-expectancy-timeline))
- **[[gallery/travel-by-mode/travel-by-mode.base|Travel by mode]]** — Trips for each travel mode, with a styled label box for each slice. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=pie-rich-text))
- **[[gallery/tree-height-and-trunk/tree-height-and-trunk.base|Tree height and trunk]]** — Two tree species, with a box for the range and a line for the average of each. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=scatter-weight))
- **[[gallery/visitors-by-channel/visitors-by-channel.base|Visitors by channel]]** — Monthly visitors from three channels on a logarithmic axis. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=line-log))
- **[[gallery/visits-between-districts/visits-between-districts.base|Visits between districts]]** — Visits in both directions between the districts of a town in one day. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=chord-simple))
- **[[gallery/water-intake/water-intake.base|Water intake]]** — Daily water intake. The background of each bar shows the 3,000 mL goal. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=bar-background))
- **[[gallery/weather-by-region/weather-by-region.base|Weather by region]]** — Small lines in a matrix compare three weather values for three regions. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=matrix-sparkline))
- **[[gallery/wind-by-hour/wind-by-hour.base|Wind by hour]]** — The wind speed as a line, with an arrow for the direction of the wind at each hour. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-wind))
- **[[gallery/work-requests-by-stage/work-requests-by-stage.base|Work requests by stage]]** — Work request flow through four stages, with a distinct node style for each stage. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=sankey-levels))
- **[[gallery/workouts-in-two-seasons/workouts-in-two-seasons.base|Workouts in two seasons]]** — Workout minutes on two vertical calendars, with three named color bands. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=calendar-vertical))
- **[[gallery/yield-with-uncertainty/yield-with-uncertainty.base|Yield with uncertainty]]** — The average harvest of each plot, with a bar for the lowest and highest result. ([ECharts example](https://echarts.apache.org/examples/en/editor.html?c=custom-error-bar))
