import type { EChartsOption, GaugeSeriesOption } from 'echarts'
import { isSmallChart } from '../compact-layout'
import type { BaseTransformerOptions, BasesData } from './base'
import { formatValue } from './formatters'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { getNestedValue, minMax } from './bases-values'
import { getItemNotes } from './item-notes'
import * as R from 'remeda'

export type GaugeAggregation = 'sum' | 'avg' | 'min' | 'max' | 'last'
export type Aggregation = GaugeAggregation

export const AGGREGATIONS: readonly GaugeAggregation[] = [
  'sum',
  'avg',
  'min',
  'max',
  'last',
] as const

export function isAggregation(value: unknown): value is GaugeAggregation {
  return typeof value === 'string' && AGGREGATIONS.some(a => a === value)
}

export interface GaugeColorBand {
  readonly threshold: number
  readonly color: string
}

// Parses the comma-separated "threshold:color" list (e.g.
// "30:#67e0e3,70:#37a2da,100:#fd666d") into color-band definitions, mirroring
// the comma-separated list convention BaseChartView already uses for
// visualMapColor. Invalid pairs (non-numeric threshold, missing color) are
// dropped rather than breaking the whole list.
export function parseColorBands(raw: unknown): ReadonlyArray<GaugeColorBand> | undefined {
  if (typeof raw !== 'string' || !raw.trim()) {
    return undefined
  }

  const bands: readonly GaugeColorBand[] = raw
    .split(',')
    .map((pair): GaugeColorBand | null => {
      const [thresholdStr, color] = pair.split(':').map(s => s.trim())
      const threshold = Number(thresholdStr)
      return thresholdStr && color && !Number.isNaN(threshold) ? { threshold, color } : null
    })
    .filter((band): band is GaugeColorBand => band !== null)

  return bands.length > 0 ? bands : undefined
}

// The default text of ECharts is for a gauge of about 400 px. In a small gauge, the
// scale labels, the name, and the value are on top of each other.
const SMALL_GAUGE_LAYOUT: Readonly<GaugeSeriesOption> = {
  splitNumber: 4,
  axisLabel: { fontSize: 10, distance: 14 },
  title: { fontSize: 12, offsetCenter: [0, '28%'] },
}

export interface GaugeTransformerOptions extends BaseTransformerOptions {
  readonly min?: number
  readonly max?: number
  readonly aggregation?: GaugeAggregation
  readonly colorBands?: ReadonlyArray<GaugeColorBand> | undefined
}

// ECharts' GaugeColorStop is the fixed 2-tuple `[number, ColorString]`; a
// plain `(number | string)[]` isn't assignable since it lacks a known length.
// The `Mutable` prefix opts this out of type-declaration-immutability; the
// `Option` suffix opts it out of prefer-immutable-types (which exempts
// echarts option types via ignoreTypePattern). A plain `readonly [number,
// string]` can't be used here: this plugin version reports readonly tuples
// as `Mutable`.
type MutableGaugeColorStopOption = [number, string]

function aggregateValues(values: readonly number[], aggregation: GaugeAggregation): number {
  if (values.length === 0) {
    return 0
  }
  switch (aggregation) {
    case 'avg': {
      const mean = R.mean(values) ?? 0
      return Math.round(mean * 10) / 10
    }
    case 'min':
      return minMax(values)?.min ?? 0
    case 'max':
      return minMax(values)?.max ?? 0
    case 'last':
      return values.at(-1) ?? 0
    case 'sum':
      return R.sum(values)
  }
}

interface GaugeRow {
  readonly value: number
  readonly row: unknown
}

/** The minimum, maximum, and last value come from some of the rows. The others use all rows. */
function getGaugeRows(
  rows: readonly GaugeRow[],
  aggregation: GaugeAggregation,
  total: number,
): readonly GaugeRow[] {
  switch (aggregation) {
    case 'min':
    case 'max':
      return rows.filter(d => d.value === total)
    case 'last':
      return rows.slice(-1)
    case 'sum':
    case 'avg':
      return rows
  }
}

export function createGaugeChartOption(
  data: BasesData,
  valueProp: string,
  options?: GaugeTransformerOptions,
): EChartsOption {
  const rows: readonly GaugeRow[] = R.pipe(
    data,
    R.map((row): GaugeRow => ({ value: Number(getNestedValue(row, valueProp)), row })),
    R.filter(d => !Number.isNaN(d.value)),
  )

  const aggregation = options?.aggregation ?? 'sum'
  const total = aggregateValues(
    rows.map(d => d.value),
    aggregation,
  )

  const min = options?.min ?? 0
  const max = options?.max ?? 100

  // ECharts' gauge axisLine.lineStyle.color takes [fraction, color] stops,
  // where fraction is 0-1 across the whole min-max range -- not the band's
  // own absolute threshold value. Bands are user-facing in absolute terms
  // (e.g. "70" on a 0-100 gauge), so convert here, sorting first since
  // ECharts requires ascending stops to render correctly.
  const colorBands = options?.colorBands
  const axisLineColor: ReadonlyArray<MutableGaugeColorStopOption> | undefined =
    colorBands && colorBands.length > 0
      ? R.pipe(
          colorBands,
          R.sortBy(band => band.threshold),
          R.map((band): MutableGaugeColorStopOption => [
            Math.min(1, Math.max(0, (band.threshold - min) / (max - min))),
            band.color,
          ]),
        )
      : undefined

  const isSmall = isSmallChart(options)
  const seriesItem: GaugeSeriesOption = {
    type: 'gauge',
    min: min,
    max: max,
    ...(axisLineColor ? { axisLine: { lineStyle: { color: [...axisLineColor] } } } : {}),
    // Disable the solid progress arc when colorBands are configured so it does
    // not paint over axisLine.lineStyle.color; the gauge pointer needle remains
    // visible against the banded arc.
    progress: {
      show: !axisLineColor,
    },
    ...(isSmall ? SMALL_GAUGE_LAYOUT : {}),
    detail: {
      ...(isSmall ? { fontSize: 20, offsetCenter: [0, '75%'] } : {}),
      valueAnimation: true,
      formatter: options?.valueFormat
        ? (value: number) => formatValue(value, options.valueFormat)
        : '{value}',
    },
    data: [
      {
        value: total,
        name: options?.yAxisLabel ?? valueProp,
        ...getItemNotes(getGaugeRows(rows, aggregation, total).map(d => d.row)),
      },
    ],
  }

  return {
    series: [seriesItem],
    tooltip: {
      formatter: asTooltipFormatter(
        (param: {
          readonly seriesName?: string
          readonly name?: string
          readonly value?: string | number
        }) => {
          const value = param.value ?? total
          const formatted = options?.valueFormat ? formatValue(value, options.valueFormat) : value
          return `${escapeTooltipText(param.seriesName ?? '')} <br/>${escapeTooltipText(param.name ?? '')} : ${escapeTooltipText(formatted)}`
        },
      ),
    },
  }
}
