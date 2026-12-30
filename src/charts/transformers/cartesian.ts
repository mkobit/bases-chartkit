import type {
  EChartsOption,
  SeriesOption,
  LineSeriesOption,
  BarSeriesOption,
  DataZoomComponentOption,
} from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { LARGE_SERIES_OPTIONS, PROGRESSIVE_SERIES_OPTIONS } from './base'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { asTooltipFormatter } from './tooltip'
import { formatValue, getValueFormatter } from './formatters'
import { buildSeriesRows, isSeriesRow } from './series-rows'
import type { SeriesRow } from './series-rows'

export interface CartesianTransformerOptions extends BaseTransformerOptions {
  readonly smooth?: boolean
  readonly showSymbol?: boolean
  readonly areaStyle?: boolean
  readonly stack?: boolean
  readonly seriesProp?: string
}

export interface CartesianTooltipParam {
  readonly seriesName?: string
  readonly marker?: string
  // See scatter.ts's identical comment: ECharts' CallbackDataParams.value for
  // an object-row dataset source is the WHOLE raw row, not a single scalar --
  // and that object-row shape means the default formatter-less tooltip can
  // never label multi-dim values via `dimensions`/`displayName` here either,
  // so a custom formatter is required.
  readonly value: unknown
}

interface CartesianTooltipRow {
  readonly param: CartesianTooltipParam
  readonly row: SeriesRow
}

// Axis-trigger tooltips hand back one param per series active at that
// category, same array shape as pictorial-bar.ts's formatTooltip.
function formatTooltip(
  params: CartesianTooltipParam | ReadonlyArray<CartesianTooltipParam>,
  xAxisLabel: string,
  formatNumber: (value: number) => string,
): string {
  const list: ReadonlyArray<CartesianTooltipParam> = Array.isArray(params) ? params : [params]
  const validRows: ReadonlyArray<CartesianTooltipRow> = list
    .map((p): CartesianTooltipRow | null =>
      isSeriesRow(p.value) ? { param: p, row: p.value } : null,
    )
    .filter((r): r is CartesianTooltipRow => r !== null)
  const first = validRows[0]
  if (!first) {
    return ''
  }
  const lines = validRows
    .map(({ param, row }) => {
      const marker = param.marker ?? ''
      const yText = row.y === null ? '-' : formatNumber(row.y)
      return `${marker}${row.s}: ${yText}`
    })
    .join('<br/>')
  return `<b>${xAxisLabel}: ${first.row.x}</b><br/>${lines}`
}

export function createCartesianChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  chartType: 'bar' | 'line',
  options?: CartesianTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const isStacked = options?.stack
  const flipAxis = options?.flipAxis ?? false
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600

  const {
    categories: xAxisData,
    datasets,
    series,
  } = buildSeriesRows(data, xProp, yProp, { seriesProp, defaultSeriesName: yAxisLabel })

  const xAxisFormat = options?.xAxisFormat
  const yAxisFormat = options?.yAxisFormat ?? options?.valueFormat
  const formattedXLabels = xAxisFormat
    ? xAxisData.map(val => formatValue(val, xAxisFormat))
    : xAxisData

  // Smart axis label overlap avoidance: rotate/thin once compact mode,
  // category count, or label widths make rendering every label at 0deg unreadable.
  const {
    interval: xAxisInterval,
    rotate: xAxisRotate,
    hideOverlap: xAxisHideOverlap,
  } = getAxisLabelOverlapOptions(xAxisData.length, isCompact, options?.xAxisLabelRotate, flipAxis, {
    labels: formattedXLabels,
    containerWidth,
  })

  const seriesOptions: ReadonlyArray<SeriesOption> = series.map(
    ({ name, datasetIndex }): SeriesOption => {
      const base = {
        name,
        datasetIndex,
        encode: flipAxis
          ? { x: 'y', y: 'x', tooltip: ['x', 'y', 's'] }
          : { x: 'x', y: 'y', tooltip: ['x', 'y', 's'] },
      } as const

      return chartType === 'line'
        ? ((): LineSeriesOption => {
            const lineItem: LineSeriesOption = {
              ...base,
              type: 'line',
              ...PROGRESSIVE_SERIES_OPTIONS,
              ...(options?.smooth ? { smooth: true } : {}),
              ...(options?.showSymbol === false ? { showSymbol: false } : {}),
              ...(options?.areaStyle ? { areaStyle: {} } : {}),
              ...(isStacked ? { stack: 'total' } : {}),
            }
            return lineItem
          })()
        : ((): BarSeriesOption => {
            const barItem: BarSeriesOption = {
              ...base,
              type: 'bar',
              ...LARGE_SERIES_OPTIONS,
              ...(!seriesProp ? { colorBy: 'data' as const } : {}),
              ...(isStacked ? { stack: 'total' } : {}),
            }
            return barItem
          })()
    },
  )

  const dataZoomOptions: ReadonlyArray<DataZoomComponentOption> =
    isCompact && !flipAxis
      ? [
          {
            type: 'slider',
            show: true,
            xAxisIndex: [0],
            bottom: 10,
            height: 20,
          },
          {
            type: 'inside',
            xAxisIndex: [0],
          },
        ]
      : []

  const opt: EChartsOption = {
    dataset: [...datasets],
    xAxis: flipAxis
      ? {
          type: 'value',
          name: yAxisLabel,
          axisLabel: {
            hideOverlap: xAxisHideOverlap,
            ...(yAxisFormat ? { formatter: (val: unknown) => formatValue(val, yAxisFormat) } : {}),
          },
        }
      : {
          type: 'category',
          data: [...xAxisData],
          name: xAxisLabel,
          axisLabel: {
            rotate: xAxisRotate,
            interval: xAxisInterval,
            hideOverlap: xAxisHideOverlap,
            ...(xAxisFormat ? { formatter: (val: unknown) => formatValue(val, xAxisFormat) } : {}),
          },
        },
    yAxis: flipAxis
      ? {
          type: 'category',
          data: [...xAxisData],
          name: xAxisLabel,
          axisLabel: {
            rotate: xAxisRotate,
            ...(xAxisFormat ? { formatter: (val: unknown) => formatValue(val, xAxisFormat) } : {}),
          },
        }
      : {
          type: 'value',
          name: yAxisLabel,
          ...(yAxisFormat
            ? { axisLabel: { formatter: (val: unknown) => formatValue(val, yAxisFormat) } }
            : {}),
        },
    series: [...seriesOptions],
    tooltip: {
      trigger: 'axis',
      formatter: asTooltipFormatter(
        (params: CartesianTooltipParam | ReadonlyArray<CartesianTooltipParam>) =>
          formatTooltip(params, xAxisLabel, getValueFormatter(options)),
      ),
    },
    grid: getCartesianGridOption(options, { hasDataZoomSlider: isCompact && !flipAxis }),
    ...getLegendEntry(options),
    ...(dataZoomOptions.length > 0 ? { dataZoom: [...dataZoomOptions] } : {}),
  }

  return opt
}
