import * as R from 'remeda'
import { roundStep } from '../transformers/round-step'

export interface HistogramBin {
  readonly start: number
  readonly end: number
  readonly count: number
}

const MAX_BINS = 200

// Removes the binary rounding error of a product such as 3 * 0.1.
function toCleanNumber(value: number): number {
  return Number(value.toPrecision(12))
}

function countBins(values: readonly number[], width: number): readonly HistogramBin[] {
  const toIndex = (value: number): number => Math.floor(toCleanNumber(value / width))
  const counts = R.countBy(values, toIndex)
  const first = toIndex(Math.min(...values))
  const last = toIndex(Math.max(...values))
  return R.range(first, last + 1).map((index): HistogramBin => ({
    start: toCleanNumber(index * width),
    end: toCleanNumber((index + 1) * width),
    count: counts[index] ?? 0,
  }))
}

/**
 * Counts values in bins of equal width. A bin contains its start value but not
 * its end value. Without `binWidth`, the width is a round number and Sturges' rule
 * sets the approximate number of bins, as in the histogram chart.
 */
export function toHistogram(values: readonly number[], binWidth?: number): readonly HistogramBin[] {
  const range = Math.max(...values) - Math.min(...values)
  const automaticWidth = range > 0 ? roundStep(range / Math.ceil(Math.log2(values.length) + 1)) : 1
  return values.length === 0
    ? []
    : countBins(values, Math.max(binWidth ?? automaticWidth, range / MAX_BINS))
}
