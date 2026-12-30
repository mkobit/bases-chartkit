import type { EChartsOption, BarSeriesOption } from 'echarts'
import * as R from 'remeda'
import type { BasesData, BaseTransformerOptions } from './base'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { getNestedValue } from './bases-values'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { COLOR_TOKENS, STYLE_TOKENS } from './tokens'

export const MAX_HISTOGRAM_BINS = 500

export interface HistogramTransformerOptions extends BaseTransformerOptions {
  readonly binCount?: number | undefined
  readonly binWidth?: number
}

type HistogramBin = Readonly<{
  label: string
  count: number
}>

export function createHistogramChartOption(
  data: BasesData,
  valueProp: string,
  options?: HistogramTransformerOptions,
): EChartsOption {
  // Number(...) coercion is required: Bases' note.get() returns a wrapper
  // object (e.g. `{ icon, data: 60 }`) for numeric properties, not a raw
  // number — it does support numeric coercion via its own valueOf(), but
  // `typeof` on the wrapper itself is always 'object'. null/undefined are
  // filtered before coercion since Number(null) is 0, not NaN.
  const values: readonly number[] = R.pipe(
    data,
    R.map(row => getNestedValue(row, valueProp)),
    R.filter(v => v !== null && v !== undefined),
    R.map(Number),
    R.filter((v): v is number => !Number.isNaN(v)),
  )

  const n = values.length

  const sortedValues: readonly number[] = R.sortBy(values, v => v)
  const min = R.first(sortedValues) ?? 0
  const max = R.last(sortedValues) ?? 0
  const rangeVal = max - min
  const safeRange = rangeVal === 0 ? 1 : rangeVal

  // Precedence: binWidth > binCount > Sturges (clamped to MAX_HISTOGRAM_BINS)
  const sturges = Math.ceil(Math.log2(n) + 1)
  const defaultBinCount = Math.min(MAX_HISTOGRAM_BINS, Math.max(1, options?.binCount ?? sturges))

  const hasBinWidth = (options?.binWidth ?? 0) > 0
  const requestedBinWidth = options?.binWidth ?? 1
  const rawBinCountFromWidth = hasBinWidth
    ? Math.max(1, Math.ceil(safeRange / requestedBinWidth))
    : defaultBinCount
  const binCountFromWidth = Math.min(MAX_HISTOGRAM_BINS, rawBinCountFromWidth)

  // If binWidth was clamped to MAX_HISTOGRAM_BINS, widen bins so all values
  // stay within [0, binCountFromWidth - 1].
  const finalBinWidth = hasBinWidth
    ? rawBinCountFromWidth > MAX_HISTOGRAM_BINS
      ? safeRange / binCountFromWidth
      : requestedBinWidth
    : safeRange / defaultBinCount

  const binCounts: Readonly<Record<number, number>> = R.pipe(
    values,
    R.map(v => {
      const rawIndex = Math.floor((v - min) / finalBinWidth)
      return Math.min(binCountFromWidth - 1, Math.max(0, rawIndex))
    }),
    R.groupBy(idx => idx),
    R.mapValues((group: readonly number[]) => group.length),
  )

  const bins: ReadonlyArray<HistogramBin> = R.pipe(
    R.range(0, binCountFromWidth),
    R.map((i): HistogramBin => {
      const binMin = min + i * finalBinWidth
      const binMax = min + (i + 1) * finalBinWidth
      const label = `${binMin.toFixed(2)} - ${binMax.toFixed(2)}`
      return { label, count: binCounts[i] ?? 0 }
    }),
  )

  const xAxisData: readonly string[] = R.map(bins, b => b.label)
  const seriesData: readonly number[] = R.map(bins, b => b.count)

  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600
  const {
    interval: xAxisInterval,
    rotate: xAxisRotate,
    hideOverlap: xAxisHideOverlap,
  } = getAxisLabelOverlapOptions(xAxisData.length, isCompact, options?.xAxisLabelRotate, false, {
    labels: xAxisData,
    containerWidth,
  })

  const series: BarSeriesOption = {
    name: options?.yAxisLabel ?? 'Frequency',
    type: 'bar',
    barCategoryGap: STYLE_TOKENS.gap.histogramCategory,
    large: true,
    data: [...seriesData],
    itemStyle: {
      color: COLOR_TOKENS.palettes.categorical[0],
    },
  }

  const chartOption: EChartsOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    ...getLegendEntry(options),
    grid: getCartesianGridOption(options),
    xAxis: {
      type: 'category',
      data: [...xAxisData],
      ...(options?.xAxisLabel !== undefined ? { name: options.xAxisLabel } : {}),
      axisLabel: {
        rotate: xAxisRotate,
        interval: xAxisInterval,
        hideOverlap: xAxisHideOverlap,
      },
      axisTick: {
        alignWithLabel: true,
      },
    },
    yAxis: {
      type: 'value',
      name: options?.yAxisLabel ?? 'Frequency',
    },
    series: [series],
  }

  return n === 0 ? {} : chartOption
}
