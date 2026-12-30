# Example vault generator

This directory contains deterministic generator scripts for `bases-chartkit-example-vault/`.

## Layout rules

- Put one primary `.base` file in each chart type directory (for example, `bar/Basic.base`) with multiple entries under `views:`.
- Create a separate `.base` file (for example, `bar/CustomData.base`) only when a variant needs a different note schema or dataset.
- Put backing notes in `<chartType>/notes/` (for example, `bar/notes/Dept-Spend-0.md`).
- Put examples from the Apache ECharts gallery in [gallery/recipes/](gallery/recipes/), one file for each recipe, not in `registry.ts`. Each recipe writes to `gallery/<recipe-id>/`. Read [echarts-gallery-coverage.md](../../docs/designs/echarts-gallery-coverage.md) for the workflow.

## Demo data rules

- Generate 10 to 30 datapoints per series (15 to 50 for heatmaps, maps, timelines, and candlesticks).
- Use multi-color palettes, `itemStyle` gradients, or category groupings instead of monotone defaults.
- Include natural variance such as peaks, valleys, non-monotonic trends, and negative values where applicable.
- Use realistic dates across weeks, months, or quarters instead of consecutive days.
- Read [dataviz.md](../../.agents/references/dataviz.md) when you select palettes, gradients, or axis intervals.

## Standard view set

Each chart type spec in [registry.ts](registry.ts) should include views for:

1. `Basic <ChartType>`: default view with default styling and clear axis titles.
2. Layout or orientation variant: horizontal or flipped axes, polar projections, or radial layouts.
3. Theme and visual styling variant: custom color palettes, dark theme backgrounds, or gradient fills.
4. Feature and option variant: custom tooltips, legend placements, `dataZoom` controls, or `markLine` and `markPoint` annotations.
5. Domain-specific variants: attribute sizing, stacking, or multi-series grouping.

## Screenshot updates

Follow [AGENTS.md](../../AGENTS.md#screenshot-review) before you commit changes that affect example chart visuals.
