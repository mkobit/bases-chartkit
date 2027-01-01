import type { DataZoomComponentOption, EChartsOption } from 'echarts'
import type { BaseTransformerOptions } from './transformers/base'
import { isRecord } from './transformers/bases-values'

/** A chart narrower than this has no space for an axis name beside the plot. */
export const NARROW_CHART_WIDTH_PX = 400

/** A chart lower than this has no space for a zoom slider or a subtitle. */
export const LOW_CHART_HEIGHT_PX = 320

const isBelow = (size: number | undefined, limit: number): boolean =>
  size !== undefined && size > 0 && size < limit

export const isNarrowChart = (options?: BaseTransformerOptions): boolean =>
  isBelow(options?.containerWidth, NARROW_CHART_WIDTH_PX)

export const isLowChart = (options?: BaseTransformerOptions): boolean =>
  isBelow(options?.containerHeight, LOW_CHART_HEIGHT_PX)

export const isSmallChart = (options?: BaseTransformerOptions): boolean =>
  isNarrowChart(options) || isLowChart(options)

const CATEGORY_ZOOM_SLIDER: Readonly<DataZoomComponentOption> = {
  type: 'slider',
  show: true,
  xAxisIndex: [0],
  bottom: 10,
  height: 20,
}
const CATEGORY_ZOOM_INSIDE: Readonly<DataZoomComponentOption> = { type: 'inside', xAxisIndex: [0] }

/** Lets the user zoom the category axis of a compact chart, also without a slider. */
export function getCategoryZoom(hasSlider: boolean): readonly DataZoomComponentOption[] {
  return hasSlider ? [CATEGORY_ZOOM_SLIDER, CATEGORY_ZOOM_INSIDE] : [CATEGORY_ZOOM_INSIDE]
}

/** A legend of one series only repeats the name of the axis. */
export function hasRedundantLegend(option: EChartsOption): boolean {
  return (
    option.legend !== undefined &&
    option.xAxis !== undefined &&
    Array.isArray(option.series) &&
    option.series.length === 1
  )
}

/** Moves the name of the x axis from the end of the axis to the space below it. */
export function moveXAxisNameBelow(option: EChartsOption): EChartsOption {
  const { xAxis } = option
  return isRecord(xAxis) && !Array.isArray(xAxis)
    ? { ...option, xAxis: { ...xAxis, nameLocation: 'middle' } }
    : option
}

/** Space for the name of the y axis, which is beside the toolbar. */
const LOW_GRID_TOP_PX = 40
/** Space for the name of the y axis below a title, a top legend, or the toolbar. */
const LOW_GRID_TOP_WITH_HEADER_PX = 56

/** Gives the plot some of the default space of ECharts above it, unless the chart type sets that space. */
export function raisePlot(option: EChartsOption): EChartsOption {
  const { grid, legend, title, xAxis, yAxis } = option
  const hasTopLegend = isRecord(legend) && legend['bottom'] === undefined
  // The name of a second y axis is on the right, where the toolbar is.
  const hasHeader = title !== undefined || hasTopLegend || Array.isArray(yAxis)
  const top = hasHeader ? LOW_GRID_TOP_WITH_HEADER_PX : LOW_GRID_TOP_PX
  return xAxis === undefined || Array.isArray(grid) || grid?.top !== undefined
    ? option
    : { ...option, grid: { ...grid, top } }
}
