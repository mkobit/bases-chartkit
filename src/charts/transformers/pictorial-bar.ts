import type { EChartsOption, PictorialBarSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { getValueFormatter } from './formatters'
import { buildSeriesRows, isSeriesRow } from './series-rows'
import type { SeriesRow } from './series-rows'

export interface PictorialBarTransformerOptions extends BaseTransformerOptions {
  readonly symbol?: string | undefined
  // BasesOptions dropdowns hand back their raw string key ('true'/'false'), not a boolean.
  readonly symbolRepeat?: boolean | 'fixed' | 'true' | 'false' | undefined
  readonly symbolClip?: boolean | undefined
  readonly symbolSize?: number | string | undefined
  readonly seriesProp?: string | undefined
}

export interface PictorialBarTooltipParam {
  readonly seriesName?: string
  readonly marker?: string
  // See scatter.ts's identical comment: ECharts' CallbackDataParams.value for
  // an object-row dataset source is the WHOLE raw row, not a single scalar --
  // and (also as in scatter.ts) that same object-row shape means the default
  // formatter-less tooltip can never label multi-dim values via `dimensions`/
  // `displayName` here either, so a custom formatter is required.
  readonly value: unknown
}

interface PictorialBarTooltipRow {
  readonly param: PictorialBarTooltipParam
  readonly row: SeriesRow
}

export function formatTooltip(
  params: PictorialBarTooltipParam | ReadonlyArray<PictorialBarTooltipParam>,
  formatNumber: (value: number) => string = getValueFormatter(),
): string {
  const list: ReadonlyArray<PictorialBarTooltipParam> = Array.isArray(params) ? params : [params]
  const validRows: ReadonlyArray<PictorialBarTooltipRow> = list
    .map((p): PictorialBarTooltipRow | null =>
      isSeriesRow(p.value) ? { param: p, row: p.value } : null,
    )
    .filter((r): r is PictorialBarTooltipRow => r !== null)
  const first = validRows[0]
  if (!first) {
    return ''
  }
  const lines = validRows
    .map(({ param, row }) => {
      const marker = param.marker ?? ''
      const seriesLabel = param.seriesName || row.s
      const yText = row.y === null ? '-' : formatNumber(row.y)
      return `${marker}${seriesLabel ? `${escapeTooltipText(seriesLabel)}: ` : ''}${escapeTooltipText(yText)}`
    })
    .join('<br/>')
  return `<b>${escapeTooltipText(first.row.x)}</b><br/>${lines}`
}

export function createPictorialBarChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: PictorialBarTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp
  const flipAxis = options?.flipAxis ?? false
  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600

  const {
    categories: xAxisData,
    datasets,
    series,
  } = buildSeriesRows(data, xProp, yProp, { seriesProp, defaultSeriesName: yAxisLabel })

  // Smart axis label overlap avoidance: rotate/thin once compact mode,
  // category count, or label widths make rendering every label at 0deg unreadable.
  const {
    interval: categoryAxisInterval,
    rotate: categoryAxisRotate,
    hideOverlap: categoryAxisHideOverlap,
  } = getAxisLabelOverlapOptions(xAxisData.length, isCompact, options?.xAxisLabelRotate, flipAxis, {
    labels: xAxisData,
    containerWidth,
  })

  const seriesOptions: ReadonlyArray<PictorialBarSeriesOption> = series.map(
    ({ name, datasetIndex }): PictorialBarSeriesOption => {
      // Handle string booleans from BasesOptions dropdowns. Default to a repeating
      // pictogram when unset -- a single non-repeating symbol is stretched to
      // fill the entire bar's bounding box by ECharts, which for most symbols
      // (especially 'rect') is visually indistinguishable from a plain bar.
      const rawRepeat = options?.symbolRepeat
      const symbolRepeat =
        rawRepeat === undefined || rawRepeat === true || rawRepeat === 'true'
          ? true
          : rawRepeat === false || rawRepeat === 'false'
            ? false
            : rawRepeat

      // Symbol clipping ensures repeated/fixed symbols accurately encode and
      // visually convey bar values rather than quantizing to integer symbol counts
      // (where each block is the same size and different values look identical).
      const symbolClip = options?.symbolClip ?? true

      return {
        name,
        type: 'pictorialBar',
        datasetIndex,
        ...(!seriesProp ? { colorBy: 'data' as const } : {}),
        // If flipped: X-Axis is Value (y data), Y-Axis is Category (x data)
        encode: flipAxis
          ? { x: 'y', y: 'x', tooltip: ['x', 'y', 's'] }
          : { x: 'x', y: 'y', tooltip: ['x', 'y', 's'] },
        symbol: options?.symbol || 'circle',
        symbolRepeat: symbolRepeat,
        symbolClip: symbolClip,
        symbolSize:
          options?.symbolSize !== undefined && options?.symbolSize !== ''
            ? options.symbolSize
            : '100%',
      }
    },
  )

  const opt: EChartsOption = {
    dataset: [...datasets],
    xAxis: flipAxis
      ? {
          type: 'value',
          name: yAxisLabel,
          axisLabel: {
            hideOverlap: categoryAxisHideOverlap,
          },
          splitLine: { show: false },
        }
      : {
          type: 'category',
          data: [...xAxisData],
          name: xAxisLabel,
          axisLabel: {
            rotate: categoryAxisRotate,
            interval: categoryAxisInterval,
            hideOverlap: categoryAxisHideOverlap,
          },
          splitLine: { show: false },
        },
    yAxis: flipAxis
      ? {
          type: 'category',
          data: [...xAxisData],
          name: xAxisLabel,
          axisLabel: {
            rotate: categoryAxisRotate,
            interval: categoryAxisInterval,
          },
          splitLine: { show: false },
        }
      : {
          type: 'value',
          name: yAxisLabel,
          splitLine: { show: false },
        },
    series: [...seriesOptions],
    tooltip: {
      trigger: 'axis',
      formatter: asTooltipFormatter(
        (params: PictorialBarTooltipParam | ReadonlyArray<PictorialBarTooltipParam>) =>
          formatTooltip(params, getValueFormatter(options)),
      ),
    },
    grid: getCartesianGridOption(options),
    ...getLegendEntry(options),
  }

  return opt
}
