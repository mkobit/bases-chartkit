import type {
  EChartsOption,
  SeriesOption,
  LineSeriesOption,
  BarSeriesOption,
  DataZoomComponentOption,
  YAXisComponentOption,
} from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { extractFilePath, getNestedValue, safeToString, toFiniteNumber } from './bases-values'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { asTooltipFormatter } from './tooltip'
import { formatValue } from './formatters'
import * as R from 'remeda'

export interface ComboTransformerOptions extends BaseTransformerOptions {
  readonly primaryType?: 'bar' | 'line'
  readonly primaryStack?: boolean
  readonly seriesProp?: string
  readonly overlayProp?: string
  readonly overlayType?: 'line' | 'bar' | 'scatter'
  readonly overlayDualAxis?: boolean
  readonly overlayYAxisLabel?: string
  readonly overlayYAxisFormat?: string
  readonly smooth?: boolean
  readonly showSymbol?: boolean
}

export interface ComboTooltipParam {
  readonly seriesName?: string
  readonly marker?: string
  readonly value: unknown
  readonly axisValueLabel?: string
}

interface NormalizedRow {
  readonly x: string
  readonly primaryY: number | null
  readonly series: string
  readonly overlayY: number | null
  readonly filePath: string | undefined
}

function formatTooltipValue(value: unknown, pattern?: string): string {
  if (value === null || value === undefined) {
    return '-'
  }
  if (pattern) {
    return formatValue(value, pattern)
  }
  if (typeof value === 'number') {
    return value.toLocaleString('en-US')
  }
  return safeToString(value)
}

function escapeTooltipText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function formatComboTooltip(
  params: ComboTooltipParam | ReadonlyArray<ComboTooltipParam>,
  xAxisLabel: string,
  getPattern: (seriesName: string | undefined) => string | undefined,
): string {
  const list: ReadonlyArray<ComboTooltipParam> = Array.isArray(params) ? params : [params]
  const first = list[0]
  if (!first) {
    return ''
  }
  const category = first.axisValueLabel ?? ''

  const lines = list
    .map(param => {
      const marker = param.marker ?? ''
      const seriesName = escapeTooltipText(param.seriesName ?? '')
      const valText = escapeTooltipText(
        formatTooltipValue(param.value, getPattern(param.seriesName)),
      )
      return `${marker}${seriesName}: ${valText}`
    })
    .join('<br/>')

  return category
    ? `<b>${escapeTooltipText(xAxisLabel)}: ${escapeTooltipText(category)}</b><br/>${lines}`
    : lines
}

function createComboPoint(value: number | null, filePath?: string) {
  return value !== null && filePath !== undefined ? { value, filePath } : value
}

export function createComboChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: ComboTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const primaryType = options?.primaryType ?? 'bar'
  const primaryStack = options?.primaryStack ?? seriesProp !== undefined
  const overlayProp = options?.overlayProp
  const overlayType = options?.overlayType ?? 'line'
  const overlayDualAxis = options?.overlayDualAxis ?? true

  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp
  const overlayYAxisLabel = options?.overlayYAxisLabel ?? overlayProp ?? 'Overlay'

  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600

  const normalizedData: ReadonlyArray<NormalizedRow> = R.map(data, (item): NormalizedRow => {
    const xValRaw = getNestedValue(item, xProp)
    const primaryRaw = toFiniteNumber(getNestedValue(item, yProp))
    const sValRaw = seriesProp ? getNestedValue(item, seriesProp) : undefined
    const overlayRaw = overlayProp ? toFiniteNumber(getNestedValue(item, overlayProp)) : null

    return {
      x: xValRaw === undefined || xValRaw === null ? 'Unknown' : safeToString(xValRaw),
      primaryY: primaryRaw,
      series:
        seriesProp && sValRaw !== undefined && sValRaw !== null
          ? safeToString(sValRaw)
          : yAxisLabel,
      overlayY: overlayRaw,
      filePath: extractFilePath(item),
    }
  })

  const xAxisData: readonly string[] = R.pipe(
    normalizedData,
    R.map(d => d.x),
    R.unique(),
  )

  const xAxisFormat = options?.xAxisFormat
  const formattedXLabels = xAxisFormat
    ? xAxisData.map(val => formatValue(val, xAxisFormat))
    : xAxisData

  const {
    interval: xAxisInterval,
    rotate: xAxisRotate,
    hideOverlap: xAxisHideOverlap,
  } = getAxisLabelOverlapOptions(xAxisData.length, isCompact, options?.xAxisLabelRotate, false, {
    labels: formattedXLabels,
    containerWidth,
  })

  const seriesNames: readonly string[] = R.pipe(
    normalizedData,
    R.map(d => d.series),
    R.unique(),
  )

  const primarySeriesList: ReadonlyArray<SeriesOption> = seriesNames.map((name): SeriesOption => {
    const seriesRows = normalizedData.filter((d): boolean => d.series === name)
    const seriesData = xAxisData.map(cat => {
      const match = seriesRows.find((r): boolean => r.x === cat)
      return createComboPoint(match?.primaryY ?? null, match?.filePath)
    })

    return primaryType === 'line'
      ? ((): LineSeriesOption => ({
          name,
          type: 'line',
          yAxisIndex: 0,
          data: [...seriesData],
          ...(primaryStack ? { stack: 'primary_total' } : {}),
          ...(options?.smooth ? { smooth: true } : {}),
          ...(options?.showSymbol === false ? { showSymbol: false } : {}),
        }))()
      : ((): BarSeriesOption => ({
          name,
          type: 'bar',
          yAxisIndex: 0,
          data: [...seriesData],
          ...(primaryStack ? { stack: 'primary_total' } : {}),
          ...(!seriesProp ? { colorBy: 'data' as const } : {}),
        }))()
  })

  const overlayData = overlayProp
    ? xAxisData.map(cat => {
        const match = normalizedData.find((row): boolean => row.x === cat && row.overlayY !== null)
        return createComboPoint(match?.overlayY ?? null, match?.filePath)
      })
    : []
  const overlaySeriesList: ReadonlyArray<SeriesOption> = overlayProp
    ? [
        {
          name: overlayYAxisLabel,
          type: overlayType,
          yAxisIndex: overlayDualAxis ? 1 : 0,
          data: overlayData,
          ...(overlayType === 'line' && options?.smooth ? { smooth: true } : {}),
          ...(overlayType === 'line' && options?.showSymbol === false ? { showSymbol: false } : {}),
        },
      ]
    : []

  const allSeries: ReadonlyArray<SeriesOption> = [...primarySeriesList, ...overlaySeriesList]

  const yAxisFormat = options?.yAxisFormat ?? options?.valueFormat
  const overlayYAxisFormat = options?.overlayYAxisFormat
  const tooltipFormat = options?.valueFormat ?? options?.yAxisFormat

  const yAxes: ReadonlyArray<YAXisComponentOption> =
    overlayProp && overlayDualAxis
      ? [
          {
            type: 'value',
            name: yAxisLabel,
            position: 'left',
            alignTicks: true,
            ...(yAxisFormat
              ? { axisLabel: { formatter: (val: unknown) => formatValue(val, yAxisFormat) } }
              : {}),
          },
          {
            type: 'value',
            name: overlayYAxisLabel,
            position: 'right',
            alignTicks: true,
            ...(overlayYAxisFormat
              ? { axisLabel: { formatter: (val: unknown) => formatValue(val, overlayYAxisFormat) } }
              : {}),
          },
        ]
      : [
          {
            type: 'value',
            name: yAxisLabel,
            position: 'left',
            ...(yAxisFormat
              ? { axisLabel: { formatter: (val: unknown) => formatValue(val, yAxisFormat) } }
              : {}),
          },
        ]

  const dataZoomOptions: ReadonlyArray<DataZoomComponentOption> = isCompact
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
    xAxis: {
      type: 'category',
      data: [...xAxisData],
      name: xAxisLabel,
      ...(overlayProp && overlayDualAxis
        ? {
            nameLocation: 'middle',
            nameGap: 30,
          }
        : {}),
      axisLabel: {
        rotate: xAxisRotate,
        interval: xAxisInterval,
        hideOverlap: xAxisHideOverlap,
        ...(xAxisFormat ? { formatter: (val: unknown) => formatValue(val, xAxisFormat) } : {}),
      },
    },
    yAxis: [...yAxes],
    series: [...allSeries],
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
      },
      formatter: asTooltipFormatter(
        (params: ComboTooltipParam | ReadonlyArray<ComboTooltipParam>) =>
          formatComboTooltip(params, xAxisLabel, name =>
            overlayProp && name === overlayYAxisLabel
              ? (overlayYAxisFormat ?? (overlayDualAxis ? undefined : tooltipFormat))
              : tooltipFormat,
          ),
      ),
    },
    grid: getCartesianGridOption(options, { hasDataZoomSlider: isCompact }),
    ...getLegendEntry(options),
    ...(dataZoomOptions.length > 0 ? { dataZoom: [...dataZoomOptions] } : {}),
  }

  return opt
}
