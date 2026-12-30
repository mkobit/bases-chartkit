import type { EChartsOption, ParallelSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { PROGRESSIVE_SERIES_OPTIONS } from './base'
import { getNestedValue, safeToString } from './bases-values'
import { withItemNotes } from './item-notes'
import { getLegendOption } from './legend'
import { STYLE_TOKENS } from './tokens'
import * as R from 'remeda'

// The ECharts default of 0.45 makes the lines faint on a dark background.
const DEFAULT_LINE_OPACITY = 0.8

export interface ParallelTransformerOptions extends BaseTransformerOptions {
  readonly seriesProp?: string | undefined
  readonly dimensionLabels?: Readonly<Record<string, string>>
  readonly layout?: 'horizontal' | 'vertical' | undefined
  readonly smooth?: boolean | undefined
  readonly lineOpacity?: number | undefined
  readonly lineWidth?: number | undefined
  readonly parallelAxisDefault?: Readonly<Record<string, unknown>>
}

type ParallelAxisSpec = Readonly<{
  dim: number
  name: string
  type: 'value' | 'category'
  data?: readonly string[]
}>

interface ParallelRow {
  readonly values: ReadonlyArray<number | string | null>
  readonly row: unknown
}

export function createParallelChartOption(
  data: BasesData,
  dimensionsStr: string,
  options?: ParallelTransformerOptions,
): EChartsOption {
  const dims: readonly string[] = dimensionsStr
    .split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0)

  return dims.length === 0
    ? {
        title: {
          text: 'No dimensions specified',
        },
      }
    : ((): EChartsOption => {
        const seriesProp = options?.seriesProp
        const layout: 'horizontal' | 'vertical' | undefined =
          options?.layout ??
          (options?.flipAxis !== undefined
            ? options.flipAxis
              ? 'vertical'
              : 'horizontal'
            : undefined)

        // Use standard map to avoid remeda type issues with indexed map in strict mode
        const parallelAxis: readonly ParallelAxisSpec[] = dims.map(
          (dim, index): ParallelAxisSpec => {
            const values: readonly unknown[] = R.map(data, item => getNestedValue(item, dim))

            const nonNullValues: readonly unknown[] = R.filter(
              values,
              v => v !== null && v !== undefined && v !== '',
            )
            const isNumeric = nonNullValues.every(v => !Number.isNaN(Number(v)))

            const name = options?.dimensionLabels?.[dim] ?? dim

            return isNumeric && nonNullValues.length > 0
              ? {
                  dim: index,
                  name,
                  type: 'value' as const,
                }
              : ((): ParallelAxisSpec => {
                  const uniqueVals: readonly string[] = R.pipe(
                    nonNullValues,
                    R.map(safeToString),
                    R.unique(),
                  )
                  return {
                    dim: index,
                    name,
                    type: 'category' as const,
                    data: uniqueVals,
                  }
                })()
          },
        )

        const seriesDataMap: Readonly<Record<string, ReadonlyArray<ParallelRow>>> = R.pipe(
          data,
          R.groupBy(item => {
            return seriesProp
              ? (() => {
                  const sValRaw = getNestedValue(item, seriesProp)
                  return sValRaw !== undefined && sValRaw !== null
                    ? safeToString(sValRaw)
                    : 'Unknown'
                })()
              : 'Series 1'
          }),
          R.mapValues((items: BasesData): ReadonlyArray<ParallelRow> =>
            R.map(items, (item): ParallelRow => ({
              row: item,
              values: R.map(dims, (dim, index): number | string | null => {
                const valRaw = getNestedValue(item, dim)

                return valRaw === null || valRaw === undefined || valRaw === ''
                  ? null
                  : (() => {
                      // Look up by index, not by resolved axis name — the
                      // axis `name` may now be a friendly displayName that
                      // no longer matches the raw `dim` property path.
                      const axis = parallelAxis[index]
                      const isNum = axis?.type === 'value'
                      return isNum ? Number(valRaw) : safeToString(valRaw)
                    })()
              }),
            })),
          ),
        )

        const series: ReadonlyArray<ParallelSeriesOption> = R.map(
          R.keys(seriesDataMap),
          (name): ParallelSeriesOption => {
            const sData = seriesDataMap[name] ?? []
            return {
              name: name,
              type: 'parallel' as const,
              ...PROGRESSIVE_SERIES_OPTIONS,
              ...(options?.smooth ? { smooth: true } : {}),
              lineStyle: {
                width: options?.lineWidth ?? STYLE_TOKENS.strokeWidth.medium,
                opacity: options?.lineOpacity ?? DEFAULT_LINE_OPACITY,
                ...(options?.smooth ? { smooth: true } : {}),
              },
              // ECharts wants a fresh mutable row array per line; build it here
              // at the option boundary from the readonly pipeline rows.
              // eslint-disable-next-line functional/prefer-immutable-types -- genuine ECharts mutable-array boundary, see comment above.
              data: sData.map(({ values, row }) => withItemNotes([...values], [row])),
              // Without this, ECharts' default dimension inference flags only
              // the LAST axis column as `defaultedTooltip` (confirmed live:
              // hovering any point along a 3-axis row's line showed only the
              // 3rd axis's value, same defaultedTooltip fallback bug fixed
              // for candlestick's OHLC dims -- see candlestick.ts). Must use
              // raw numeric column indices, not the 'dim0'/'dim1'/... names
              // ECharts assigns for display -- those names don't exist yet
              // when encode is resolved (no `dimensions:` array is declared
              // on this series), so `dataDimNameMap.get('dim0')` in
              // createDimensions.js's encodeDefMap loop returns undefined
              // and the string form silently resolves to nothing (confirmed
              // live: string form left every dim's otherDims empty, same as
              // having no encode.tooltip at all).
              encode: {
                tooltip: dims.map((_, index) => index),
              },
            }
          },
        )

        const option: EChartsOption = {
          parallel: {
            left: '5%',
            right: '13%',
            bottom: '10%',
            top: '20%',
            ...(layout ? { layout } : {}),
            parallelAxisDefault: {
              type: 'value',
              nameLocation: 'end',
              nameGap: 20,
              ...(options?.parallelAxisDefault ?? {}),
            },
          },
          // ECharts wants fresh mutable axis (and per-axis data) arrays, same
          // boundary rule as the series `data` build below.
          parallelAxis: parallelAxis.map(
            ({
              data: categories,
              ...axis
            }): Readonly<{
              readonly dim: number
              readonly name: string
              readonly type: 'value' | 'category'
              readonly data?: string[]
            }> => ({
              ...axis,
              ...(categories ? { data: [...categories] } : {}),
            }),
          ),
          series: [...series],
          tooltip: {
            trigger: 'item',
          },
          ...(getLegendOption(options)
            ? {
                legend: {
                  data: R.keys(seriesDataMap),
                  ...getLegendOption(options),
                },
              }
            : {}),
          ...(options?.theme ? { theme: options.theme } : {}),
        }

        return option
      })()
}
