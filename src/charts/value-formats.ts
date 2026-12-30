import type { EChartsOption } from 'echarts'
import type { BaseTransformerOptions, ChartType } from './transformers/base'
import { isRecord } from './transformers/bases-values'
import { formatValue } from './transformers/formatters'

// These charts put the categories on the vertical axis when `flipAxis` is on.
// The x options then apply to the vertical axis.
const FLIPPABLE_CHART_TYPES: ReadonlySet<ChartType> = new Set<ChartType>([
  'bar',
  'line',
  'bullet',
  'histogram',
  'pictorialBar',
  'waterfall',
])

type GetPattern = (axisType: unknown) => string | undefined

/** Adds the format to an axis, unless the chart already formats its labels. */
function withAxisFormat<T extends object>(axis: T, getPattern: GetPattern): T {
  const axisLabel = 'axisLabel' in axis && isRecord(axis.axisLabel) ? axis.axisLabel : {}
  const pattern = getPattern('type' in axis ? axis.type : undefined)
  return !pattern || axisLabel['formatter'] !== undefined
    ? axis
    : Object.assign({}, axis, {
        axisLabel: { ...axisLabel, formatter: (value: unknown) => formatValue(value, pattern) },
      })
}

// A second axis has its own unit, such as the percentages of a Pareto chart.
function withFirstAxisFormat<T extends object>(axis: T | T[], getPattern: GetPattern): T | T[] {
  return Array.isArray(axis)
    ? axis.map((item, index) => (index === 0 ? withAxisFormat(item, getPattern) : item))
    : withAxisFormat(axis, getPattern)
}

function withTooltipFormat(option: EChartsOption, pattern: string | undefined): EChartsOption {
  const { tooltip } = option
  const format = (value: unknown): string => formatValue(value, pattern)
  return !pattern || !tooltip || Array.isArray(tooltip) || tooltip.formatter !== undefined
    ? option
    : {
        ...option,
        tooltip: {
          ...tooltip,
          valueFormatter: (value: unknown) =>
            Array.isArray(value) ? value.map(format).join(', ') : format(value),
        },
      }
}

/** Applies the axis and value formats to a chart that does not apply them itself. */
export function applyValueFormats(
  option: EChartsOption,
  chartType: ChartType,
  options: BaseTransformerOptions = {},
): EChartsOption {
  // The labels of a histogram already contain the formatted limits.
  const getXPattern: GetPattern = _axisType =>
    chartType === 'histogram' ? undefined : options.xAxisFormat
  // The value format is for numbers, so it does not apply to categories.
  const getYPattern: GetPattern = axisType =>
    options.yAxisFormat || (axisType === 'category' ? undefined : options.valueFormat)
  const isFlipped = options.flipAxis === true && FLIPPABLE_CHART_TYPES.has(chartType)

  return withTooltipFormat(
    {
      ...option,
      ...(option.xAxis
        ? { xAxis: withFirstAxisFormat(option.xAxis, isFlipped ? getYPattern : getXPattern) }
        : {}),
      ...(option.yAxis
        ? { yAxis: withFirstAxisFormat(option.yAxis, isFlipped ? getXPattern : getYPattern) }
        : {}),
    },
    options.valueFormat || options.yAxisFormat,
  )
}
