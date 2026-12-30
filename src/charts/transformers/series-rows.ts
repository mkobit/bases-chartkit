import type { DatasetComponentOption } from 'echarts'
import type { BasesData } from './base'
import { extractRowMetadata, getNestedValue, isRecord, safeToString } from './bases-values'
import { asDatasetSource } from './echarts-casts'
import * as R from 'remeda'

/** One note as a point of a category chart. */
export interface SeriesRow {
  readonly x: string
  readonly y: number | null
  readonly s: string
  readonly rowIndex: number
  readonly filePath?: string
}

export interface SeriesSource {
  readonly name: string
  readonly datasetIndex: number
}

export interface SeriesRowOptions {
  readonly seriesProp?: string | undefined
  /** The name when a note has no series value. */
  readonly defaultSeriesName: string
}

export interface SeriesRows {
  /** The different x values, in the order of the notes. */
  readonly categories: readonly string[]
  readonly datasets: ReadonlyArray<DatasetComponentOption>
  readonly series: ReadonlyArray<SeriesSource>
}

export function isSeriesRow(value: unknown): value is SeriesRow {
  return isRecord(value) && 'x' in value && 'y' in value && 's' in value
}

/**
 * Prepares the notes for a chart with categories, one number, and an optional
 * series property. With a series property, each series has its own dataset.
 */
export function buildSeriesRows(
  data: BasesData,
  xProp: string,
  yProp: string,
  options: SeriesRowOptions,
): SeriesRows {
  const { seriesProp, defaultSeriesName } = options

  const rows: ReadonlyArray<SeriesRow> = R.map(data, (item, index): SeriesRow => {
    const x = getNestedValue(item, xProp)
    const y = Number(getNestedValue(item, yProp))
    const series = seriesProp ? getNestedValue(item, seriesProp) : undefined
    const { rowIndex, filePath } = extractRowMetadata(item, index)

    return {
      x: x === undefined || x === null ? 'Unknown' : safeToString(x),
      y: Number.isNaN(y) ? null : y,
      s: series === undefined || series === null ? defaultSeriesName : safeToString(series),
      rowIndex,
      ...(filePath !== undefined ? { filePath } : {}),
    }
  })

  const seriesNames: readonly string[] = R.unique(R.map(rows, row => row.s))
  const seriesDatasets: ReadonlyArray<DatasetComponentOption> = seriesProp
    ? seriesNames.map((name): DatasetComponentOption => ({
        transform: { type: 'filter', config: { dimension: 's', value: name } },
      }))
    : []

  return {
    categories: R.unique(R.map(rows, row => row.x)),
    datasets: [{ source: asDatasetSource(rows) }, ...seriesDatasets],
    series: seriesNames.map((name, index): SeriesSource => ({
      name,
      datasetIndex: seriesProp ? index + 1 : 0,
    })),
  }
}
