import * as fc from 'fast-check'
import { bellCurveInteger } from './bell-curve'

// Center and spread of the taste-test scores (0 to 100) for each product.
const PRODUCT_SCORE_PROFILES = [
  { product: 'Matcha Latte', inStore: 78, online: 70, spread: 26 },
  { product: 'Milk Tea', inStore: 64, online: 68, spread: 38 },
  { product: 'Walnut Brownie', inStore: 85, online: 61, spread: 18 },
  { product: 'Espresso', inStore: 72, online: 55, spread: 30 },
  { product: 'Fruit Tea', inStore: 48, online: 57, spread: 44 },
  { product: 'Cold Brew', inStore: 69, online: 74, spread: 22 },
]

/**
 * Arbitrary for boxplot data: 24 scores for each product and sales channel.
 */
export const boxplotChartArbitrary = fc
  .tuple(
    ...PRODUCT_SCORE_PROFILES.flatMap(profile =>
      [
        { channel: 'In-Store', center: profile.inStore },
        { channel: 'Online', center: profile.online },
      ].map(({ channel, center }) =>
        fc
          .array(bellCurveInteger({ center, spread: profile.spread }), {
            minLength: 24,
            maxLength: 24,
          })
          .map(scores =>
            scores.map(score => ({
              category: profile.product,
              channel,
              value: Math.max(0, Math.min(100, score)),
            })),
          ),
      ),
    ),
  )
  .map(groups => ({ type: 'boxplot', data: groups.flat() }))

/**
 * Arbitrary for histogram data: request latency in milliseconds.
 * Most requests come from the cache and are fast. Database requests are slower,
 * and a small number of requests are very slow, which gives a long right tail.
 */
export const histogramChartArbitrary = fc
  .tuple(
    fc.array(bellCurveInteger({ center: 70, spread: 60 }), { minLength: 130, maxLength: 130 }),
    fc.array(bellCurveInteger({ center: 190, spread: 110 }), { minLength: 75, maxLength: 75 }),
    fc.array(bellCurveInteger({ center: 370, spread: 120 }), { minLength: 15, maxLength: 15 }),
  )
  .map(requests => ({
    type: 'histogram',
    data: requests.flat().map(value => ({ value })),
  }))

/**
 * Data for the pareto chart: support tickets for each cause, in no special order.
 * The first three causes give about 75% of the tickets.
 */
export const paretoChartArbitrary = fc.constant({
  type: 'pareto',
  data: [
    { name: 'Billing question', value: 96 },
    { name: 'Login failure', value: 412 },
    { name: 'Broken link', value: 21 },
    { name: 'Slow page', value: 168 },
    { name: 'Sync conflict', value: 287 },
    { name: 'Missing email', value: 58 },
    { name: 'Export error', value: 39 },
    { name: 'Wrong language', value: 14 },
    { name: 'Typing error', value: 9 },
  ],
})

const WATERFALL_STEP_NAMES = [
  'Starting Balance',
  'Q1 Gross Revenue',
  'R&D Operations',
  'Marketing Campaign',
  'Q2 Gross Revenue',
  'Infrastructure Cost',
  'Tax & Interest',
  'Net Balance',
] as const

/**
 * Arbitrary for Waterfall data.
 * Generates a realistic financial balance sequence of positive and negative changes.
 */
export const waterfallChartArbitrary = fc
  .array(fc.integer({ min: -60, max: 120 }), {
    minLength: WATERFALL_STEP_NAMES.length,
    maxLength: WATERFALL_STEP_NAMES.length,
  })
  .map(changes => {
    // First and last steps are absolute totals (opening/closing balance); middle
    // steps are positive/negative deltas. Net Balance is the accumulated opening
    // balance plus every delta, so the closing total bar lands exactly where the
    // deltas leave off rather than needing the caller to hand-fake it (bck-h0b).
    const startingBalance = 500
    const lastIndex = WATERFALL_STEP_NAMES.length - 1
    const deltas: readonly number[] = WATERFALL_STEP_NAMES.map((_, i) => {
      const rawVal = changes[i] ?? 0
      return i % 2 === 1 ? Math.abs(rawVal) * 3 : -Math.abs(rawVal) * 2
    })
    const netBalance = startingBalance + deltas.slice(1, lastIndex).reduce((sum, d) => sum + d, 0)
    return {
      type: 'waterfall',
      data: WATERFALL_STEP_NAMES.map((step, i) => {
        const isTotal = i === 0 || i === lastIndex
        const value = i === 0 ? startingBalance : i === lastIndex ? netBalance : (deltas[i] ?? 0)
        return {
          step,
          value,
          isTotal,
        }
      }),
    }
  })
