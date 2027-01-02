import type { EChartsOption, FunnelSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getNestedValue, isRecord, safeToString } from './bases-values'
import { getItemNotes, type ItemNotes } from './item-notes'
import { isSmallChart } from '../compact-layout'
import { getLegendEntry } from './legend'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { formatValue } from './formatters'
import * as R from 'remeda'

export interface FunnelTransformerOptions extends BaseTransformerOptions {
  readonly sort?: 'descending' | 'ascending' | 'none'
  readonly funnelAlign?: 'left' | 'right' | 'center'
  readonly gap?: number
  readonly borderRadius?: number
}

interface FunnelDataPoint extends ItemNotes {
  readonly name: string
  readonly value: number
}

interface FunnelRow {
  readonly name: string
  readonly value: number
  readonly row: unknown
}

export interface FunnelTooltipParam {
  readonly name: string
  readonly value: unknown
}

export function formatTooltip(param: FunnelTooltipParam, valueFormat: string): string {
  const rawValue =
    isRecord(param.value) && 'value' in param.value ? param.value['value'] : param.value
  const formatted = formatValue(rawValue, valueFormat)
  return `${escapeTooltipText(param.name)} : ${escapeTooltipText(formatted)}`
}

export function createFunnelChartOption(
  data: BasesData,
  nameProp: string,
  valueProp: string,
  options?: FunnelTransformerOptions,
): EChartsOption {
  // Aggregate rows that share a name so duplicate categories sum into a
  // single funnel stage instead of one segment per row.
  const grouped: Readonly<Record<string, readonly FunnelRow[]>> = R.pipe(
    data,
    R.map((item): FunnelRow => {
      const valRaw = getNestedValue(item, nameProp)
      const name = valRaw === undefined || valRaw === null ? 'Unknown' : safeToString(valRaw)

      const val = Number(getNestedValue(item, valueProp))
      return {
        name: name,
        value: Number.isNaN(val) ? 0 : val,
        row: item,
      }
    }),
    R.groupBy(d => d.name),
  )

  const resolvedSort: 'descending' | 'ascending' | 'none' | undefined =
    options?.sort ?? (options?.flipAxis ? 'ascending' : undefined)
  const effectiveSort = resolvedSort ?? 'descending'

  const aggregatedData: ReadonlyArray<FunnelDataPoint> = R.pipe(
    R.keys(grouped),
    R.map((name): FunnelDataPoint => ({
      name,
      value: R.sumBy(grouped[name] ?? [], d => d.value),
      ...getItemNotes((grouped[name] ?? []).map(d => d.row)),
    })),
  )

  const seriesData: ReadonlyArray<FunnelDataPoint> =
    effectiveSort === 'none'
      ? aggregatedData
      : R.sortBy(aggregatedData, [x => x.value, effectiveSort === 'ascending' ? 'asc' : 'desc'])

  const legendEntry = getLegendEntry(options)
  const hideLabels = isSmallChart(options) && legendEntry.legend !== undefined

  const seriesItem: FunnelSeriesOption = {
    type: 'funnel',
    // Prevent the smallest funnel segment from tapering to a 0%-width tip
    // where centered inside labels overflow the segment edges.
    minSize: '28%',
    data: [...seriesData],
    ...(resolvedSort ? { sort: resolvedSort } : {}),
    ...(options?.funnelAlign ? { funnelAlign: options.funnelAlign } : {}),
    ...(options?.gap !== undefined ? { gap: options.gap } : {}),
    ...(options?.borderRadius !== undefined
      ? {
          itemStyle: {
            borderRadius: options.borderRadius,
          },
        }
      : {}),
    label: hideLabels ? { show: false } : { show: true, position: 'inside' },
  }

  const valueFormat = options?.valueFormat

  const opt: EChartsOption = {
    series: [seriesItem],
    tooltip: {
      trigger: 'item',
      formatter:
        valueFormat !== undefined
          ? asTooltipFormatter((param: FunnelTooltipParam) => formatTooltip(param, valueFormat))
          : '{b} : {c}%',
    },
    ...legendEntry,
    ...(options?.theme ? { theme: options.theme } : {}),
  }

  return opt
}
