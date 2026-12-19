# Composite overlay charts

* **Author**: Mike Kobit
* **Status**: Implemented proof of concept
* **Date**: 2026-09-25

## Overview

The `combo-chart` Obsidian Bases view plots a primary metric and an optional overlay on one categorical x-axis. Users configure the chart through the Bases view inspector. The overlay can share the primary y-axis or use an independent scale on the right.

## The problem

Actual revenue, sales targets, and margin rates often need to be compared at the same point in time. Separate single-type charts make users align categories by hand. Writing an ECharts option override for a mixed chart requires knowing the series and axis configuration.

## Goals

* Register `combo-chart` as a dedicated Bases view with the standard property pickers and chart options.
* Support bars with a trend line, stacked bars with an overlay line, and bars with scatter targets. Allow bar or line primary series and line, bar, or scatter overlays.
* Partition the primary metric by a series property and allow stacking while keeping the overlay independent.
* Support an optional secondary y-axis with aligned ticks for metrics with different units or scales, and show the two metrics together in an axis-triggered tooltip.

## Non-goals

* Dashboard layouts that arrange independent charts in a grid (historical issue `bck-i9b.9`).
* An unbounded list of series in the Bases inspector.
* Non-Cartesian overlays such as scatter on a pie or map.

## Duplicate categories and source notes

The primary series uses the first matching row in Bases order for each category and group, even if its value is missing. The overlay uses the first row with a finite value for each category across groups. Each plotted point links to its selected row when that row has a source note.

## Critical user journeys (CUJs)

### CUJ 1: Compare revenue with a target

* **Given** a Bases query with quarter, revenue, and target properties.
* **When** the user selects Combo chart, sets quarter as the x property, revenue as the primary bar metric, and target as the overlay line metric.
* **Then** the bars and line share the quarter categories, and hovering a quarter shows both metrics.

### CUJ 2: Compare metrics with different units

* **Given** a view showing revenue and margin rate.
* **When** the user enables the secondary y-axis.
* **Then** revenue uses the left axis and margin uses the right axis, with aligned ticks and independent labels and formats. Disabling the secondary axis puts both series on the left scale.

### CUJ 3: Compare a regional breakdown with an overall target

* **Given** data with revenue by quarter and region and an overall target per quarter.
* **When** the user selects region as the series property and enables primary stacking.
* **Then** the regional bars stack per quarter, and the target line remains unstacked. A missing target leaves the primary bars visible.

## Non-functional requirements

* **Compatibility**. Obsidian Bases remains responsible for querying, filtering, formulas, and sorting. The preset uses the existing ECharts Cartesian components and introduces no runtime dependency.
* **Localization**. The view name and combo-specific controls use `views.combo.*` strings and reuse common and line control labels.
* **Readability**. Align dual-axis ticks and use the shared axis label overlap, layout, and legend helpers. Preserve primary categories when the overlay has missing values.

## Technical plan

### Decisions

* Register a dedicated preset to keep the Bases inspector focused. `ComboChartView` builds on `BaseChartView` and dispatches through `transformDataToChartOption` to `createComboChartOption`.
* Use two metric streams to fit the flat `BasesOptions` interface. The primary stream uses the x and y properties, a render type, optional series grouping, and a stack toggle. The overlay has its own property, render type, secondary-axis toggle, label, and format.
* Build one category axis from the Bases rows. Assign the primary series to y-axis index 0 and the overlay to index 1 when the secondary axis is enabled. Configure both value axes with `alignTicks: true` in dual-axis mode.

### Risks / Trade-offs

* The inspector exposes one overlay property. The preset's `echartsOption` JSON override can customize the generated option. The generic `echarts` view also supports arbitrary series through declarative YAML and the shared dataset.
* Sparse overlays need missing values represented as gaps. Explicit nulls and duplicate categories need particular care because they affect which values the transformer selects.
* Aligning series by category involves repeated scans for each group and category. Large datasets with many categories and groups may make synchronous transforms expensive.

## Drift alignment

Reviewed against `8c0c331fd08143bbcfd84bdbc7a2a1bfcb00b915` and the [shared Bases dataset and generic ECharts design](shared-bases-dataset-and-generic-echarts-view.md).

### Verified matches

* [Plugin startup](../../src/main.ts) calls [`registerChartViews`](../../src/views/register-views.ts), which registers `ComboChartView` with a localized name and standard options. The [view-type list](../../src/charts/registered-views.ts) includes `combo-chart` and feeds the [generic registration E2E test](../../e2e/bases-registration.e2e.ts).
* The [view](../../src/views/combo-chart-view.ts), [English locale](../../src/lang/locales/en.json), and [transformer](../../src/charts/transformers/combo.ts) implement the two-stream inspector, shared categories, primary grouping and stacking, and an independent overlay. Dual-axis mode sets left and right positions and `alignTicks: true`, and the overlay uses index 1. Single-axis mode uses index 0 for both.
* The [unit tests](../../tests/charts/transformers/combo.test.ts) cover bar plus line, grouped stacked bars plus unstacked line, scatter overlay, line plus bar, both axis modes, and axis-triggered tooltip formatting. They verify generated ECharts options.
* Property lookup delegates Bases property evaluation to the existing helpers. The preset uses per-series data arrays while the [generic view](../../src/views/echarts-view.ts) uses the typed shared dataset. Both paths fit the system design's incremental migration scope and keep Bases as the query engine.

* Missing or invalid metric values render as gaps. The axis tooltip uses the ECharts axis value label and escapes text in the heading and series lines.

### Verified drifts

* The archived plan calls the stack and overlay label keys `stack` and `overlayLabel`. The inspector and view use `primaryStack` and `overlayYAxisLabel`, and also expose `overlayYAxisFormat`, line smoothing, and symbol visibility. The secondary axis defaults to enabled when an overlay is configured and the toggle is unset.

### Coverage gaps

* No combo-specific scenario was found in `scripts/vault-gen/`, and the checkout has no combo rendering E2E, chart catalog entry, or screenshot. The generic registration test covers availability. Mixed-series rendering, visual tick alignment, and grouped note interactions lack runtime coverage.
