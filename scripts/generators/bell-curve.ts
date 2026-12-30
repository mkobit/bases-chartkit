import * as fc from 'fast-check'

/**
 * Integer near `center`, at most `spread` away, with a bell-shaped distribution.
 *
 * The sum of three even rolls gives the bell shape. `fc.noBias` is necessary:
 * without it, fast-check selects the limits of a range too frequently, and the
 * example data collects at the edges of the chart.
 */
export function bellCurveInteger(config: { readonly center: number; readonly spread: number }) {
  const roll = fc.noBias(fc.integer({ min: -1000, max: 1000 }))
  return fc
    .tuple(roll, roll, roll)
    .map(([a, b, c]) => Math.round(config.center + ((a + b + c) / 3000) * config.spread))
}
