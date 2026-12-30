import * as R from 'remeda'
import { z } from 'zod'
import { isRecord, safeToString } from '../transformers/bases-values'
import { aggregate, AGGREGATE_METHODS } from './aggregate'
import { toClusters } from './clusters'
import { toHexagons } from './hexbin'
import { toHistogram } from './histogram'
import { fitRegression, REGRESSION_METHODS, type Point } from './regression'

type DimensionKey = string | number
type Row = Readonly<Record<string, unknown>>
type Cell = string | number | null

interface DimensionInfo {
  readonly index: number
  readonly name?: string
}

// The part of the ECharts `ExternalSource` class that the transforms use.
interface Upstream {
  readonly count: () => number
  readonly getDimensionInfo: (dimension: DimensionKey) => DimensionInfo | null | undefined
  readonly cloneAllDimensionInfo: () => readonly DimensionInfo[]
  readonly cloneRawData: () => unknown
  readonly retrieveValue: (row: number, index: number) => unknown
}

interface TransformParam {
  readonly upstream: Upstream
  readonly config: unknown
}

const MAX_POLYNOMIAL_ORDER = 8
const FORMULA_COLUMN = 'Formula'
const CLUSTER_COLUMN = 'Cluster'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Accepts the property ID or the position of a column, and changes it to the column data. */
function columnSchema(upstream: Upstream) {
  return z
    .union([z.string(), z.number()])
    .refine((key): boolean => R.isNonNullish(upstream.getDimensionInfo(key)), {
      error: (issue): string => `The dataset has no property "${String(issue.input)}".`,
    })
    .transform((key): { readonly name: string; readonly values: readonly unknown[] } => {
      const info = upstream.getDimensionInfo(key)
      return {
        name: info?.name ?? String(key),
        values: R.range(0, upstream.count()).map((row): unknown =>
          upstream.retrieveValue(row, info?.index ?? -1),
        ),
      }
    })
}

/** Changes arrays to rows with property names, which is the format of the Bases dataset. */
function toResult(dimensions: readonly string[], rows: readonly (readonly Cell[])[]) {
  return {
    dimensions: [...dimensions],
    data: rows.map((row): Readonly<Record<string, Cell>> => R.fromEntries(R.zip(dimensions, row))),
  }
}

function toPoints(xValues: readonly unknown[], yValues: readonly unknown[]): readonly Point[] {
  return R.zip(xValues, yValues).flatMap(([x, y]) =>
    isFiniteNumber(x) && isFiniteNumber(y) ? [[x, y] as const] : [],
  )
}

function regression({ upstream, config }: TransformParam) {
  const column = columnSchema(upstream)
  const { x, y, method, order } = z
    .object({
      x: column,
      y: column,
      method: z.enum(REGRESSION_METHODS).default('linear'),
      order: z.int().min(1).max(MAX_POLYNOMIAL_ORDER).default(2),
    })
    .parse(config)
  const fit = fitRegression(toPoints(x.values, y.values), method, order)
  const points = fit?.points ?? []
  return toResult(
    [x.name, y.name, FORMULA_COLUMN],
    // The formula is only on the last point, so an end label shows it one time.
    points.map(([xValue, yValue], index) => [
      xValue,
      yValue,
      index === points.length - 1 ? (fit?.formula ?? '') : '',
    ]),
  )
}

function histogram({ upstream, config }: TransformParam) {
  const { value, ...layout } = z
    .object({
      value: columnSchema(upstream),
      binWidth: z.number().positive().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
    })
    .parse(config)
  return toResult(
    ['Start', 'End', 'Middle', 'Range', 'Count'],
    toHistogram(value.values.filter(isFiniteNumber), layout).map(({ start, end, count }) => [
      start,
      end,
      (start + end) / 2,
      `${start}–${end}`,
      count,
    ]),
  )
}

function hexbin({ upstream, config }: TransformParam) {
  const column = columnSchema(upstream)
  const { x, y, ...size } = z
    .object({ x: column, y: column, width: z.number().positive(), height: z.number().positive() })
    .parse(config)
  return toResult(
    [x.name, y.name, 'Count'],
    toHexagons(toPoints(x.values, y.values), size).map(({ center, count }) => [...center, count]),
  )
}

/** Keeps all the columns and the `_file` path of each row, so that chart items open their notes. */
function toRows(upstream: Upstream): readonly Row[] {
  const items: unknown = upstream.cloneRawData()
  const columns = upstream.cloneAllDimensionInfo()
  return R.range(0, upstream.count()).map((row): Row => {
    const item: unknown = Array.isArray(items) ? items[row] : undefined
    return isRecord(item) && !Array.isArray(item)
      ? item
      : R.fromEntries(
          columns.map(({ index, name }) => [
            name ?? String(index),
            upstream.retrieveValue(row, index),
          ]),
        )
  })
}

function clusters({ upstream, config }: TransformParam) {
  const { values, count } = z
    .object({ values: z.array(columnSchema(upstream)).min(1), count: z.int().min(2) })
    .parse(config)
  const rows = toRows(upstream)
    .map((row, index) => ({ row, vector: values.map((column): unknown => column.values[index]) }))
    .flatMap(({ row, vector }) => (vector.every(isFiniteNumber) ? [{ row, vector }] : []))
  const assignment = toClusters(
    rows.map(({ vector }) => vector),
    count,
  )
  return {
    dimensions: [
      ...upstream.cloneAllDimensionInfo().map(({ index, name }) => name ?? String(index)),
      CLUSTER_COLUMN,
    ],
    data: R.zip(rows, assignment).map(([{ row }, cluster]) => ({
      ...row,
      [CLUSTER_COLUMN]: cluster,
    })),
  }
}

function aggregateRows({ upstream, config }: TransformParam) {
  const column = columnSchema(upstream)
  const { groupBy, columns } = z
    .object({
      groupBy: column,
      columns: z
        .array(
          z.object({
            name: z.string(),
            value: column.optional(),
            method: z.enum(AGGREGATE_METHODS),
          }),
        )
        .min(1),
    })
    .parse(config)
  const groups = R.pipe(
    groupBy.values,
    R.map((value, row) => ({ value: isFiniteNumber(value) ? value : safeToString(value), row })),
    R.filter(({ value }) => value !== ''),
    R.groupBy(({ value }) => String(value)),
    R.values(),
  )
  return toResult(
    [groupBy.name, ...columns.map(({ name }) => name)],
    groups.map(group => [
      group[0].value,
      ...columns.map(({ value, method }) =>
        value === undefined
          ? group.length
          : aggregate(group.map(({ row }) => value.values[row]).filter(isFiniteNumber), method),
      ),
    ]),
  )
}

/**
 * The dataset transforms for custom ECharts views. The ECharts extension
 * `echarts-stat` cannot do this work: it reads each row as an array, and the
 * rows of the Bases dataset are objects.
 */
export const DATASET_TRANSFORMS = [
  { type: 'chartkit:regression', transform: regression },
  { type: 'chartkit:histogram', transform: histogram },
  { type: 'chartkit:hexbin', transform: hexbin },
  { type: 'chartkit:clusters', transform: clusters },
  { type: 'chartkit:aggregate', transform: aggregateRows },
]
