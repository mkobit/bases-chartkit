import * as R from 'remeda'
import { roundStep } from '../transformers/round-step'

export interface HistogramBin {
  readonly start: number
  readonly end: number
  readonly count: number
}

export interface HistogramLayout {
  readonly binWidth?: number | undefined
  readonly min?: number | undefined
  readonly max?: number | undefined
}

const MAX_BINS = 200

// Removes the binary rounding error of a product such as 3 * 0.1.
function toCleanNumber(value: number): number {
  return Number(value.toPrecision(12))
}

function countBins(
  values: readonly number[],
  { min, max }: { readonly min: number; readonly max: number },
  width: number,
): readonly HistogramBin[] {
  const toIndex = (value: number): number => Math.floor(toCleanNumber(value / width))
  const counts = R.countBy(values, toIndex)
  const lastWithValue = toIndex(Math.max(...values))
  // A limit on the start of a bin does not add that bin.
  const last = Math.max(lastWithValue, Math.ceil(toCleanNumber(max / width)) - 1)
  return R.range(toIndex(min), last + 1).map((index): HistogramBin => ({
    start: toCleanNumber(index * width),
    end: toCleanNumber((index + 1) * width),
    count: counts[index] ?? 0,
  }))
}

/**
 * Counts values in bins of equal width. A bin contains its start value but not
 * its end value. Without `binWidth`, the width is a round number and Sturges' rule
 * sets the approximate number of bins, as in the histogram chart.
 * `min` and `max` add empty bins, so that the bins agree with the limits of an axis.
 */
export function toHistogram(
  values: readonly number[],
  layout: HistogramLayout = {},
): readonly HistogramBin[] {
  const min = Math.min(...values, layout.min ?? Infinity)
  const max = Math.max(...values, layout.max ?? -Infinity)
  const range = max - min
  const automaticWidth = range > 0 ? roundStep(range / Math.ceil(Math.log2(values.length) + 1)) : 1
  return values.length === 0
    ? []
    : countBins(values, { min, max }, Math.max(layout.binWidth ?? automaticWidth, range / MAX_BINS))
}
