import type { DatasetComponentOption, EChartsOption, VisualMapComponentOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import {
  extractRowMetadata,
  getNestedValue,
  isNumericAxisValues,
  isRecord,
  minMax,
  safeToString,
  toFiniteNumber,
} from './bases-values'
import { asDatasetSource, asDimensionName } from './echarts-casts'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { formatValue, getValueFormatter } from './formatters'
import { formatCompactVisualMapLabel, getVisualMapVerticalPosition } from './visual-map'
import * as R from 'remeda'

export interface ScatterPointOptions extends BaseTransformerOptions {
  readonly seriesProp?: string
  readonly sizeProp?: string
  readonly sizeLabel?: string
}

interface ScatterDataPoint {
  readonly x: string | number | null
  readonly y: number | null
  readonly s: string
  readonly size?: number
  readonly rowIndex: number
  readonly filePath?: string
}

function isScatterDataPoint(val: unknown): val is ScatterDataPoint {
  return isRecord(val) && 'x' in val && 'y' in val && 's' in val
}

interface ScatterTooltipParam {
  readonly seriesName?: string
  readonly marker?: string
  // For a dataset with object rows, this is the full row and not one value.
  readonly value: unknown
}

// The default ECharts tooltip labels each dimension only for an array row. This
// dataset has object rows, and the default tooltip then shows values without
// labels, also when the series declares `dimensions` with a `displayName`.
function formatTooltip(
  param: ScatterTooltipParam,
  labels: { readonly x: string; readonly y: string; readonly size?: string | undefined },
  options?: ScatterPointOptions,
): string {
  const row = isScatterDataPoint(param.value) ? param.value : null
  const header = param.seriesName
    ? `${param.marker ?? ''}<b>${escapeTooltipText(param.seriesName)}</b><br/>`
    : ''
  const xText = formatValue(row?.x ?? '-', options?.xAxisFormat)
  const yText = typeof row?.y === 'number' ? getValueFormatter(options)(row.y) : '-'
  const sizeLine =
    labels.size && row?.size !== undefined
      ? `<br/>${escapeTooltipText(labels.size)}: ${escapeTooltipText(row.size.toLocaleString('en-US'))}`
      : ''
  return row
    ? `${header}${escapeTooltipText(labels.x)}: ${escapeTooltipText(xText)}<br/>${escapeTooltipText(labels.y)}: ${escapeTooltipText(yText)}${sizeLine}`
    : ''
}

/** The options that all scatter series have, for each coordinate system. */
export interface ScatterPointSeries {
  readonly name: string
  readonly datasetIndex: number
  readonly tooltipDimensions: readonly string[]
}

export interface ScatterPointParts {
  readonly isNumericX: boolean
  readonly xCategories: readonly string[]
  readonly datasets: ReadonlyArray<DatasetComponentOption>
  readonly series: ReadonlyArray<ScatterPointSeries>
  readonly tooltip: NonNullable<EChartsOption['tooltip']>
  readonly visualMap: Readonly<VisualMapComponentOption> | undefined
}

/**
 * Builds the parts that the scatter, effect scatter, and polar scatter charts
 * have in common: one dataset for each series, the size scale, and the tooltip.
 */
export function buildScatterPointParts(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: ScatterPointOptions,
): ScatterPointParts {
  const seriesProp = options?.seriesProp
  const sizeProp = options?.sizeProp
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const isNumericX = isNumericAxisValues(R.map(data, item => getNestedValue(item, xProp)))

  const normalizedData: ReadonlyArray<ScatterDataPoint> = R.map(
    data,
    (item, index): ScatterDataPoint => {
      const xRaw = getNestedValue(item, xProp)
      const yRaw = Number(getNestedValue(item, yProp))
      const sRaw = seriesProp ? getNestedValue(item, seriesProp) : undefined
      const sizeRaw = sizeProp ? Number(getNestedValue(item, sizeProp)) : undefined
      const meta = extractRowMetadata(item, index)

      return {
        x: isNumericX
          ? toFiniteNumber(xRaw)
          : xRaw === undefined || xRaw === null
            ? 'Unknown'
            : safeToString(xRaw),
        y: Number.isNaN(yRaw) ? null : yRaw,
        s: seriesProp && sRaw !== undefined && sRaw !== null ? safeToString(sRaw) : yAxisLabel,
        ...(sizeRaw !== undefined ? { size: Number.isNaN(sizeRaw) ? 0 : sizeRaw } : {}),
        rowIndex: meta.rowIndex,
        ...(meta.filePath !== undefined ? { filePath: meta.filePath } : {}),
      }
    },
  )

  const xCategories: readonly string[] = isNumericX
    ? []
    : R.pipe(
        normalizedData,
        R.map(d => d.x),
        R.filter((x): x is string => typeof x === 'string'),
        R.unique(),
      )

  const seriesNames: readonly string[] = R.pipe(
    normalizedData,
    R.map(d => d.s),
    R.unique(),
  )

  const sourceDataset: DatasetComponentOption = {
    source: asDatasetSource(normalizedData),
  }

  const filterDatasets: ReadonlyArray<DatasetComponentOption> = seriesNames.map(
    (name): DatasetComponentOption => ({
      transform: {
        type: 'filter',
        config: { dimension: 's', value: name },
      },
    }),
  )

  const datasets: ReadonlyArray<DatasetComponentOption> = [sourceDataset, ...filterDatasets]

  const visualMap: Readonly<VisualMapComponentOption> | undefined =
    !sizeProp && !options?.visualMapType
      ? undefined
      : ((): Readonly<VisualMapComponentOption> => {
          const sizes: readonly number[] = sizeProp
            ? R.pipe(
                normalizedData,
                R.map(d => d.size),
                R.filter((d): d is number => d !== undefined),
              )
            : []
          const sizeRange = minMax(sizes)
          const dataMin = sizeRange?.min ?? 0
          const dataMax = sizeRange?.max ?? 10

          const finalMinVal = options?.visualMapMin !== undefined ? options.visualMapMin : dataMin
          const finalMaxVal = options?.visualMapMax !== undefined ? options.visualMapMax : dataMax

          return {
            min: finalMinVal,
            max: finalMaxVal,
            calculable: true,
            orient: options?.visualMapOrient ?? 'horizontal',
            left: options?.visualMapLeft ?? 'center',
            ...getVisualMapVerticalPosition(options?.visualMapTop, '0%'),
            type: options?.visualMapType ?? 'continuous',
            formatter: formatCompactVisualMapLabel,
            ...(sizeProp ? { dimension: asDimensionName('size') } : {}),
            inRange: {
              ...(options?.visualMapColor ? { color: [...options.visualMapColor] } : {}),
              ...(sizeProp ? { symbolSize: [10, 50] } : {}),
            },
          }
        })()

  return {
    isNumericX,
    xCategories,
    datasets,
    series: seriesNames.map((name, index): ScatterPointSeries => ({
      name,
      datasetIndex: index + 1,
      tooltipDimensions: sizeProp ? ['x', 'y', 'size', 's'] : ['x', 'y', 's'],
    })),
    tooltip: {
      trigger: 'item',
      formatter: asTooltipFormatter((param: ScatterTooltipParam) =>
        formatTooltip(
          param,
          {
            x: xAxisLabel,
            y: yAxisLabel,
            size: sizeProp ? (options?.sizeLabel ?? sizeProp) : undefined,
          },
          options,
        ),
      ),
    },
    visualMap,
  }
}
