import type { EChartsOption, TreemapSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { asTreemapData } from './echarts-casts'
import { buildHierarchy } from './hierarchy'
import { COLOR_TOKENS, STYLE_TOKENS } from './tokens'

export interface TreemapTransformerOptions extends BaseTransformerOptions {
  /** Name of the root in the breadcrumb, where users return after they zoom in. */
  readonly rootName?: string | undefined
}

export function createTreemapChartOption(
  data: BasesData,
  pathProp: string,
  valueProp: string,
  // Common transformer options (legend, etc.) are accepted for parity with
  // every other chart type but deliberately unused: ECharts' TreemapSeries
  // has no legendVisualProvider (unlike PieSeries), so a legend component
  // would only ever show one entry for the single unnamed series, not one
  // per node. A per-node legend would need real engineering (explicit
  // legend.data + matching itemStyle.color per root branch) beyond what
  // this shared options plumbing provides.
  options?: TreemapTransformerOptions,
): EChartsOption {
  const hierarchyData = buildHierarchy(data, pathProp, valueProp)

  const hasTitle = Boolean(options?.title)
  const hasSubtitle = Boolean(options?.description)
  const top = hasSubtitle ? 56 : hasTitle ? 36 : 16

  const seriesItem: TreemapSeriesOption = {
    type: 'treemap',
    // ECharts names the root node after the series.
    ...(options?.rootName ? { name: options.rootName } : {}),
    data: [...asTreemapData(hierarchyData)],
    left: '3%',
    right: '3%',
    top,
    bottom: 36,
    roam: false, // Zoom/pan
    breadcrumb: {
      show: true,
      bottom: 4,
    },
    // Render the whole tree at once and print each non-leaf node's name in a
    // header strip. Without this, ECharts' defaults (upperLabel.show:false,
    // gapWidth:0, click-to-drill) collapse every branch into an ungrouped grid
    // of leaf tiles -- the "no tree map relationship, all flat boxes" bug. The
    // header strips plus the per-level gaps below are what make the nesting
    // legible (a sunburst gets this for free from its concentric rings).
    upperLabel: {
      show: true,
      height: 20,
      fontSize: 10,
      overflow: 'truncate',
    },
    label: {
      show: true,
      formatter: '{b}',
      fontSize: 10,
      overflow: 'break',
      padding: [2, 4],
      // Tiles use the whole palette at several saturations, so no single text
      // color is readable on all of them. White text is sharp on dark tiles,
      // and the dark outline makes it readable on bright ones. The outline also
      // works when an override changes the label format. Rich text could select
      // a color for each tile, but ECharts then moves labels to the tile top.
      color: COLOR_TOKENS.chrome.tileLabelInk,
      textBorderColor: COLOR_TOKENS.chrome.tileLabelHalo,
      textBorderWidth: STYLE_TOKENS.strokeWidth.medium,
    },
    // Per-depth framing: a gap between sibling tiles exposes the parent tile
    // behind them, so each branch reads as a contained group. Gaps widen toward
    // the root so the top-level branches separate most strongly, and leaves get
    // a light saturation lift so a branch's tiles read as one family. Gaps are
    // derived from tile geometry/color rather than a hardcoded background, so
    // they hold up in both light and dark themes.
    levels: [
      { itemStyle: { gapWidth: STYLE_TOKENS.gap.treemapLevels[0] } },
      {
        itemStyle: { gapWidth: STYLE_TOKENS.gap.treemapLevels[1] },
        colorSaturation: [...STYLE_TOKENS.treemapSaturations[0]],
      },
      {
        itemStyle: { gapWidth: STYLE_TOKENS.gap.treemapLevels[2] },
        colorSaturation: [...STYLE_TOKENS.treemapSaturations[1]],
      },
    ],
    // ECharts' treemap defaultOption hardcodes itemStyle.borderColor to an
    // opaque white design token with no dark-theme override (dark.js's
    // treemap entry only restyles the breadcrumb, unlike sunburst's, which
    // swaps borderColor to match the chart background). Treemap renders
    // each tile as two composited rects -- a full-size one filled with
    // borderColor, and a borderWidth-inset one filled with the real color
    // on top -- so at the default borderWidth: 0 this was never a visible
    // divider so much as a sub-pixel sliver of the background rect peeking
    // through at squarify-layout rounding edges. An explicit transparent
    // background rect removes that artifact in both themes instead of
    // picking one theme's background color to hardcode instead.
    itemStyle: {
      borderColor: COLOR_TOKENS.chrome.transparent,
    },
  }

  return {
    series: [seriesItem],
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c}',
    },
  }
}
