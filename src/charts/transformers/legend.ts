import type { LegendComponentOption } from 'echarts'
import type { BaseTransformerOptions } from './base'
import * as R from 'remeda'

export const TOP_LEGEND_WITH_SUBTITLE_OFFSET = 56
export const GRID_TOP_WITH_SUBTITLE_AND_TOP_LEGEND = 88
const TOP_LEGEND_WITH_TITLE_OFFSET = 32
const GRID_TOP_WITH_TITLE_AND_TOP_LEGEND = 72
// The name of the y axis is above the grid, so it needs space below a subtitle.
const GRID_TOP_WITH_SUBTITLE = 70
// Space on each side of a centered top legend. On the right it holds the
// copy/fullscreen toolbar (two icon buttons + 8px offset in `styles.css`).
const TOP_LEGEND_SIDE_MARGIN_PX = 73
export const DEFAULT_CHART_WIDTH_PX = 700
const MIN_TOP_LEGEND_WIDTH_PERCENT = 40
// ECharts defaults for a legend entry.
export const LEGEND_ICON_GAP_PX = 5
const LEGEND_ITEM_WIDTH_PX = 25
const LEGEND_PADDING_PX = 5
// A long legend on the right fills the chart height and goes below the same
// toolbar. The legend is centered, so this keeps 12% free at the top. ECharts
// shows page controls when the entries need more height.
export const RIGHT_LEGEND_MAX_HEIGHT = '76%'

export function resolveLegendPosition(
  options?: BaseTransformerOptions,
): 'top' | 'bottom' | 'left' | 'right' {
  const isCompact =
    (options?.isMobile ?? false) ||
    (options?.containerWidth !== undefined && options.containerWidth < 600)
  const defaultPosition = isCompact ? 'bottom' : 'top'
  const position = options?.legendPosition || defaultPosition
  if (position === 'bottom' || position === 'left' || position === 'right' || position === 'top') {
    return position
  }
  return 'top'
}

/** Estimates the width of 12 px text. Capital and non-ASCII characters are wider. */
export function estimateTextWidth(text: string): number {
  return R.sumBy(Array.from(text), char =>
    /[^\x20-\x7e]/.test(char) ? 13 : /[A-Z]/.test(char) ? 9 : 7.2,
  )
}

// ECharts ignores `right` when `left` is 'center', so only `width` limits the
// legend. A percentage stays correct when a small resize does not build the
// option again.
function getTopLegendWidth(containerWidth: number | undefined): string {
  const chartWidth = containerWidth || DEFAULT_CHART_WIDTH_PX
  const percent = Math.floor(100 * (1 - (2 * TOP_LEGEND_SIDE_MARGIN_PX) / chartWidth))
  return `${Math.max(MIN_TOP_LEGEND_WIDTH_PERCENT, percent)}%`
}

/**
 * Finds the width that a vertical legend on the left or right needs, so that a
 * chart without its own legend space can move away from it.
 */
export function getSideLegendInset(
  names: readonly string[],
  options?: BaseTransformerOptions,
): number {
  const longestNameWidth = Math.max(0, ...names.map(estimateTextWidth))
  const legendWidth =
    LEGEND_ITEM_WIDTH_PX + LEGEND_ICON_GAP_PX + longestNameWidth + 2 * LEGEND_PADDING_PX
  const chartWidth = options?.containerWidth || DEFAULT_CHART_WIDTH_PX
  return Math.min(Math.ceil(legendWidth), Math.floor(chartWidth / 3))
}

export interface HeaderLayout {
  /** Top of a legend that must go below the title. */
  readonly legendTop?: number
  /** Top of the plot area. Without it, the ECharts default has sufficient space. */
  readonly gridTop?: number
}

/** Finds the space that the title, the subtitle, and a top legend need together. */
export function getHeaderLayout(options?: BaseTransformerOptions): HeaderLayout {
  const hasTopLegend = Boolean(options?.legend) && resolveLegendPosition(options) === 'top'
  return options?.description
    ? hasTopLegend
      ? {
          legendTop: TOP_LEGEND_WITH_SUBTITLE_OFFSET,
          gridTop: GRID_TOP_WITH_SUBTITLE_AND_TOP_LEGEND,
        }
      : { gridTop: GRID_TOP_WITH_SUBTITLE }
    : options?.title && hasTopLegend
      ? { legendTop: TOP_LEGEND_WITH_TITLE_OFFSET, gridTop: GRID_TOP_WITH_TITLE_AND_TOP_LEGEND }
      : {}
}

export function getLegendOption(
  options?: BaseTransformerOptions,
): Readonly<LegendComponentOption> | undefined {
  const showLegend = options?.legend ?? false
  const position = resolveLegendPosition(options)

  const defaultOrient = position === 'left' || position === 'right' ? 'vertical' : 'horizontal'
  const orient = options?.legendOrient ?? defaultOrient

  const base: Readonly<LegendComponentOption> = {
    orient,
    type: 'scroll',
  }

  // A legend below the title is also below the toolbar, so it can use the full width.
  const { legendTop } = getHeaderLayout(options)
  const top: Readonly<LegendComponentOption> =
    legendTop !== undefined
      ? { top: legendTop, left: 'center' }
      : { top: 0, left: 'center', width: getTopLegendWidth(options?.containerWidth) }

  const positionMap: Readonly<
    Record<'top' | 'bottom' | 'left' | 'right', Readonly<LegendComponentOption>>
  > = {
    bottom: { bottom: 0, left: 'center' },
    left: { left: 0, top: 'middle' },
    right: { right: 0, top: 'middle', height: RIGHT_LEGEND_MAX_HEIGHT },
    top,
  }

  return showLegend ? { ...base, ...positionMap[position] } : undefined
}

/** Spread into an option object so a hidden legend adds no `legend` key. */
export function getLegendEntry(options?: BaseTransformerOptions): {
  readonly legend?: Readonly<LegendComponentOption>
} {
  const legend = getLegendOption(options)
  return legend ? { legend } : {}
}
