import * as R from 'remeda'

export const AGGREGATE_METHODS = [
  'count',
  'sum',
  'average',
  'min',
  'Q1',
  'median',
  'Q3',
  'max',
] as const
export type AggregateMethod = (typeof AGGREGATE_METHODS)[number]

type NonEmptyNumbers = readonly [number, ...number[]]

function toQuantile(values: NonEmptyNumbers, fraction: number): number {
  const sorted = R.sortBy(values, R.identity())
  const position = (sorted.length - 1) * fraction
  const lower = sorted[Math.floor(position)] ?? 0
  const upper = sorted[Math.ceil(position)] ?? 0
  return lower + (upper - lower) * (position - Math.floor(position))
}

const NUMBER_METHODS: Readonly<
  Record<Exclude<AggregateMethod, 'count' | 'sum'>, (values: NonEmptyNumbers) => number>
> = {
  average: (values): number => R.sum(values) / values.length,
  min: (values): number => Math.min(...values),
  Q1: (values): number => toQuantile(values, 0.25),
  median: (values): number => toQuantile(values, 0.5),
  Q3: (values): number => toQuantile(values, 0.75),
  max: (values): number => Math.max(...values),
}

/** Calculates one value from the numbers of a group, or `null` if the group has no numbers. */
export function aggregate(values: readonly number[], method: AggregateMethod): number | null {
  return method === 'count'
    ? values.length
    : method === 'sum'
      ? R.sum(values)
      : R.hasAtLeast(values, 1)
        ? NUMBER_METHODS[method](values)
        : null
}
