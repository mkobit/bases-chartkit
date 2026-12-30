import type { EChartsOption, BoxplotSeriesOption } from 'echarts'
// @ts-expect-error ECharts extension imports can be tricky with type definitions
import prepareBoxplotData from 'echarts/extension/dataTool/prepareBoxplotData'
import type { BaseTransformerOptions, BasesData } from './base'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { getNestedValue, isRecord, safeToString } from './bases-values'
import { getCartesianGridOption } from './grid'
import { getLegendEntry } from './legend'
import { COLOR_TOKENS } from './tokens'
import * as R from 'remeda'

export interface BoxplotTransformerOptions extends BaseTransformerOptions {
  readonly seriesProp?: string
}

type BoxplotRow = Readonly<Record<string, unknown>>

interface BoxplotResult {
  readonly boxData: number[][]
}

function isBoxplotResult(data: unknown): data is BoxplotResult {
  return isRecord(data) && 'boxData' in data && Array.isArray(data['boxData'])
}

export function createBoxplotChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: BoxplotTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const xAxisData: readonly string[] = R.pipe(
    data,
    R.map(item => {
      const xValRaw = getNestedValue(item, xProp)
      return xValRaw === undefined || xValRaw === null ? 'Unknown' : safeToString(xValRaw)
    }),
    R.unique(),
  )

  const seriesMap: Readonly<Record<string, Readonly<Record<string, readonly number[]>>>> = R.pipe(
    data,
    R.groupBy(item => {
      return !seriesProp
        ? yAxisLabel
        : (() => {
            const sRaw = getNestedValue(item, seriesProp)
            return sRaw === undefined || sRaw === null ? 'Unknown' : safeToString(sRaw)
          })()
    }),
    R.mapValues((items: readonly BoxplotRow[]): Readonly<Record<string, readonly number[]>> => {
      return R.pipe(
        items,
        R.groupBy(item => {
          const xValRaw = getNestedValue(item, xProp)
          return xValRaw === undefined || xValRaw === null ? 'Unknown' : safeToString(xValRaw)
        }),
        R.mapValues((catItems: readonly BoxplotRow[]): readonly number[] => {
          return R.pipe(
            catItems,
            R.map(item => Number(getNestedValue(item, yProp))),
            R.filter(val => !Number.isNaN(val)),
          )
        }),
      )
    }),
  )

  const seriesOptions: ReadonlyArray<BoxplotSeriesOption> = R.pipe(
    R.keys(seriesMap),
    R.map((sName): BoxplotSeriesOption => {
      const catMap: Readonly<Record<string, readonly number[]>> = seriesMap[sName] ?? {}
      const rawData: readonly (readonly number[])[] = xAxisData.map(
        (xVal): readonly number[] => catMap[xVal] || [],
      )

      const result: unknown = prepareBoxplotData(rawData)

      // ECharts' boxplot defaultOption hardcodes itemStyle.color to an
      // opaque white design token (no dark-theme override exists), while
      // leaving borderColor unset so it still resolves per-series from the
      // active color palette. An explicit transparent fill keeps that
      // palette-colored outline as the only visible box style, which reads
      // correctly in both light and dark themes without duplicating the
      // white block on a near-black background.
      const itemStyle: { readonly color: string } = {
        color: COLOR_TOKENS.chrome.transparent,
      }

      return !isBoxplotResult(result)
        ? {
            name: sName,
            type: 'boxplot' as const,
            data: [],
            itemStyle,
          }
        : {
            name: sName,
            type: 'boxplot' as const,
            data: result.boxData,
            itemStyle,
          }
    }),
  )

  const isCompact =
    (options?.isMobile ?? false) ||
    (options?.containerWidth !== undefined && options.containerWidth < 600)
  const xAxisLabelOptions = getAxisLabelOverlapOptions(
    xAxisData.length,
    isCompact,
    options?.xAxisLabelRotate,
    false,
    { labels: xAxisData, containerWidth: options?.containerWidth },
  )

  const opt: EChartsOption = {
    tooltip: {
      trigger: 'item',
      axisPointer: {
        type: 'shadow',
      },
    },
    grid: getCartesianGridOption(options),
    xAxis: {
      type: 'category',
      data: [...xAxisData],
      name: xAxisLabel,
      boundaryGap: true,
      axisLabel: xAxisLabelOptions,
      splitArea: {
        show: false,
      },
      splitLine: {
        show: false,
      },
    },
    yAxis: {
      type: 'value',
      name: yAxisLabel,
      splitArea: {
        show: true,
      },
    },
    series: [...seriesOptions],
    ...getLegendEntry(options),
  }
  return opt
}
