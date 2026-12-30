---
name: bases-chartkit
description: Configure Bases Chart Kit views in Obsidian .base files and structure note frontmatter for its 37 ECharts-based chart types. Use when choosing a chart view type, writing chart view options (xAxisProp, yAxisProp, valueProp, echartsOption, etc.), or designing note properties for charts, or when the user mentions Bases Chart Kit, chart views, or ECharts in Obsidian Bases.
---

# Bases Chart Kit

Author `.base` chart views and compatible note frontmatter for the **Bases Chart Kit** Obsidian plugin.

## Scope and boundaries

- **This skill owns**: Bases Chart Kit's 37 registered `type` IDs, chart view YAML config keys, expected note frontmatter shapes, value/axis formatters, `echartsOption` overrides, and the raw `echarts` view dataset contract.
- **Assume `obsidian-bases`** for general `.base` YAML (`filters`, `formulas`, `properties`, `summaries`, `sort`, `limit`, `groupBy`) and built-in views (`table`, `cards`, `list`, `map`, `kanban`).
- **Assume `obsidian-markdown`** for general note syntax (frontmatter delimiters, property types, wikilinks, tags).

## Critical invariants

1. **Exact property IDs**: Bind properties in view options using Bases IDs (`note.<Prop>`, `formula.<Name>`, or `file.<attr>`). Declare any `formula.<Name>` under top-level `formulas:` first.
2. **Non-uniform key names**: Several views use non-obvious or legacy keys instead of `xAxisProp`/`yAxisProp`/`valueProp`. Always verify exact keys in the reference file before writing YAML:
   - `lines-chart`: `end_x_prop`, `end_y_prop` (snake_case)
   - `parallel-chart`: `xProp` (comma-separated property IDs)
   - `radar-chart`: `xAxisProp` (indicator/entity) + `metricProps` (comma-separated)
   - `gauge-chart`: `yAxisProp` for the aggregated value (not `valueProp`)
   - `tree-chart`, `treemap-chart`, `sunburst-chart`: `xAxisProp` for slash-delimited `Path`
3. **Escape hatches**:
   - Add `echartsOption` (JSON string or YAML mapping) to any chart view to deep-merge custom ECharts options.
   - Use `type: echarts` for full custom ECharts specs; its `dataset` must include an entry with `id: "bases"` and must not set `source` or `transform` on that entry.
4. **Charts inside a note**: Write the same view YAML in a `base` code block, or embed one view with `![[File.base#View name]]`. Set `height` (for example `320px`) in a code block.

## Choose a chart family and open its reference

| Visualization goal | Registered `type` IDs | Reference to open |
| :--- | :--- | :--- |
| Trends, bars, stacked/combo, distributions, KPI targets, financial | `line-chart`, `area-chart`, `bar-chart`, `stacked-bar-chart`, `combo-chart`, `waterfall-chart`, `pareto-chart`, `histogram-chart`, `boxplot-chart`, `candlestick-chart`, `pictorial-bar-chart`, `bullet-chart` | [Cartesian & statistical charts](references/cartesian-and-statistical.md) |
| Correlations, proportions, gauges, heatmaps, radar, polar, parallel | `scatter-chart`, `effect-scatter-chart`, `bubble-chart`, `pie-chart`, `rose-chart`, `funnel-chart`, `gauge-chart`, `heatmap-chart`, `radar-chart`, `radial-bar-chart`, `polar-line-chart`, `polar-scatter-chart`, `parallel-chart` | [Circular, polar & multivariate charts](references/circular-polar-and-multivariate.md) |
| Hierarchies, node-link graphs, flows, timelines, calendar heatmaps, GeoJSON maps | `tree-chart`, `treemap-chart`, `sunburst-chart`, `graph-chart`, `sankey-chart`, `chord-chart`, `lines-chart`, `gantt-chart`, `calendar-chart`, `theme-river-chart`, `map-chart` | [Hierarchical, relational, temporal & geo charts](references/hierarchical-relational-temporal-geo.md) |
| Shared options, formatters, `visualMap*`, `echartsOption` merge, raw `echarts` view | All views + `echarts` | [Shared options, formatting & overrides](references/shared-options-and-overrides.md) |
