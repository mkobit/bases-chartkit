import * as R from 'remeda'

const ROUND_FACTORS = [1, 2, 5, 10] as const

/** Finds the nearest step of the form 1, 2, or 5 times a power of ten. */
export function roundStep(step: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(step))
  const factor =
    R.firstBy(ROUND_FACTORS, candidate =>
      Math.abs(Math.log(candidate) - Math.log(step / magnitude)),
    ) ?? 1
  return factor * magnitude
}

/** Moves the limits of a range outward to round numbers. */
export function roundRange(range: { readonly min: number; readonly max: number }): {
  readonly min: number
  readonly max: number
} {
  const step = roundStep((range.max - range.min || 1) / 5)
  return {
    min: Math.floor(range.min / step) * step,
    max: Math.ceil(range.max / step) * step,
  }
}
