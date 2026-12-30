import type { EChartsOption, BarSeriesOption } from 'echarts'
import * as R from 'remeda'
import type { BasesData, BaseTransformerOptions } from './base'
import {
  getAxisLabelOverlapOptions,
  type FlippableCategoryAxis,
  type FlippableValueAxis,
} from './axis-labels'
import { getNestedValue } from './bases-values'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { STYLE_TOKENS } from './tokens'

export const MAX_HISTOGRAM_BINS = 500

export interface HistogramTransformerOptions extends BaseTransformerOptions {
  readonly binCount?: number | undefined
  readonly binWidth?: number
}

type HistogramBin = Readonly<{
  label: string
  count: number
}>

type BinLayout = Readonly<{
  start: number
  width: number
  count: number
}>

const ROUND_FACTORS = [1, 2, 5, 10] as const
// Division can give 2.9999999999999996 for a value on the limit of a bin.
const FLOAT_TOLERANCE = 1e-9

/** Finds the nearest width of the form 1, 2, or 5 times a power of ten. */
function roundBinWidth(width: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(width))
  const factor =
    R.firstBy(ROUND_FACTORS, candidate =>
      Math.abs(Math.log(candidate) - Math.log(width / magnitude)),
    ) ?? 1
  return factor * magnitude
}

/**
 * Selects the bins. An explicit `binWidth` or `binCount` starts at the smallest value.
 * Without them, the bins have round limits, and Sturges' rule sets the approximate count.
 */
function resolveBinLayout(
  min: number,
  max: number,
  valueCount: number,
  options?: HistogramTransformerOptions,
): BinLayout {
  const range = max - min || 1
  const { binWidth, binCount } = options ?? {}

  const exactLayout = (requestedCount: number, width: number): BinLayout => {
    const count = Math.min(MAX_HISTOGRAM_BINS, Math.max(1, requestedCount))
    // Wider bins keep all values inside when the count is limited.
    return { start: min, width: requestedCount > count ? range / count : width, count }
  }

  const roundLayout = (width: number): BinLayout => {
    const start = Math.floor(min / width + FLOAT_TOLERANCE) * width
    return { start, width, count: Math.floor((max - start) / width + FLOAT_TOLERANCE) + 1 }
  }

  return binWidth !== undefined && binWidth > 0
    ? exactLayout(Math.ceil(range / binWidth), binWidth)
    : binCount !== undefined
      ? exactLayout(binCount, range / Math.max(1, binCount))
      : roundLayout(max === min ? 1 : roundBinWidth(range / Math.ceil(Math.log2(valueCount) + 1)))
}

function formatBinLimit(value: number, binWidth: number): string {
  const decimals = Math.min(100, Math.max(0, Math.ceil(-Math.log10(binWidth)) + 2))
  return String(Number(value.toFixed(decimals)))
}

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
  const layout = resolveBinLayout(min, max, n, options)

  const binCounts: Readonly<Record<number, number>> = R.pipe(
    values,
    R.map(v => {
      const rawIndex = Math.floor((v - layout.start) / layout.width + FLOAT_TOLERANCE)
      return Math.min(layout.count - 1, Math.max(0, rawIndex))
    }),
    R.groupBy(idx => idx),
    R.mapValues((group: readonly number[]) => group.length),
  )

  const bins: ReadonlyArray<HistogramBin> = R.pipe(
    R.range(0, layout.count),
    R.map((i): HistogramBin => {
      const from = formatBinLimit(layout.start + i * layout.width, layout.width)
      const to = formatBinLimit(layout.start + (i + 1) * layout.width, layout.width)
      return { label: `${from} - ${to}`, count: binCounts[i] ?? 0 }
    }),
  )

  const xAxisData: readonly string[] = R.map(bins, b => b.label)
  const seriesData: readonly number[] = R.map(bins, b => b.count)

  const flipAxis = options?.flipAxis ?? false
  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600
  const {
    interval: xAxisInterval,
    rotate: xAxisRotate,
    hideOverlap: xAxisHideOverlap,
  } = getAxisLabelOverlapOptions(xAxisData.length, isCompact, options?.xAxisLabelRotate, flipAxis, {
    labels: xAxisData,
    containerWidth,
  })

  const series: BarSeriesOption = {
    name: options?.yAxisLabel ?? 'Frequency',
    type: 'bar',
    barCategoryGap: STYLE_TOKENS.gap.histogramCategory,
    large: true,
    data: [...seriesData],
  }

  const binAxis: FlippableCategoryAxis = {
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
  }
  const countAxis: FlippableValueAxis = { type: 'value', name: options?.yAxisLabel ?? 'Frequency' }

  const chartOption: EChartsOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    ...getLegendEntry(options),
    grid: getCartesianGridOption(options),
    xAxis: flipAxis ? countAxis : binAxis,
    yAxis: flipAxis ? binAxis : countAxis,
    series: [series],
  }

  return n === 0 ? {} : chartOption
}
