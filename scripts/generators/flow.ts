import * as fc from 'fast-check'
export {
  graphChartArbitrary,
  type GraphLinkSample,
  type GraphSample,
  type NetworkZone,
} from './graph'

/**
 * Arbitrary for Sankey chart data.
 * Generates a simple multi-stage flow.
 */
export const sankeyChartArbitrary = fc.constant(null).map(() => {
  // Rich multi-stage user journey flow
  const data = [
    { source: 'Homepage', target: 'Product Page', users: 6500 },
    { source: 'Homepage', target: 'Blog', users: 3200 },
    { source: 'Ad Campaign', target: 'Product Page', users: 4800 },
    { source: 'Organic Search', target: 'Blog', users: 5100 },
    { source: 'Organic Search', target: 'Product Page', users: 2400 },
    { source: 'Product Page', target: 'Cart', users: 7200 },
    { source: 'Product Page', target: 'Exit', users: 4500 },
    { source: 'Blog', target: 'Product Page', users: 2900 },
    { source: 'Blog', target: 'Exit', users: 4400 },
    { source: 'Cart', target: 'Checkout', users: 5600 },
    { source: 'Cart', target: 'Exit', users: 1600 },
    { source: 'Checkout', target: 'Purchase', users: 4800 },
    { source: 'Checkout', target: 'Exit', users: 800 },
  ]
  return {
    type: 'sankey',
    data,
  }
})

const SUPPORT_HANDOFFS = [
  { from: 'Billing', to: 'Accounts', tickets: 42 },
  { from: 'Accounts', to: 'Billing', tickets: 31 },
  { from: 'Technical', to: 'Billing', tickets: 18 },
  { from: 'Billing', to: 'Technical', tickets: 12 },
  { from: 'Technical', to: 'Engineering', tickets: 64 },
  { from: 'Engineering', to: 'Technical', tickets: 47 },
  { from: 'Onboarding', to: 'Technical', tickets: 35 },
  { from: 'Technical', to: 'Onboarding', tickets: 9 },
  { from: 'Onboarding', to: 'Accounts', tickets: 27 },
  { from: 'Accounts', to: 'Onboarding', tickets: 21 },
  { from: 'Returns', to: 'Billing', tickets: 38 },
  { from: 'Billing', to: 'Returns', tickets: 16 },
  { from: 'Returns', to: 'Accounts', tickets: 11 },
  { from: 'Accounts', to: 'Engineering', tickets: 8 },
  { from: 'Engineering', to: 'Onboarding', tickets: 14 },
] as const

export interface ChordSample {
  readonly data: ReadonlyArray<{
    readonly from: string
    readonly to: string
    readonly tickets: number
  }>
}

/** Ticket handoffs between support teams. Most pairs have a flow in both directions. */
export const chordChartArbitrary: fc.Arbitrary<ChordSample> = fc.constant({
  data: SUPPORT_HANDOFFS,
})

/**
 * Arbitrary for Lines chart data.
 * Generates coordinate pairs.
 */
export const linesChartArbitrary = fc
  .record({
    count: fc.integer({ min: 18, max: 30 }),
  })
  .chain(config => {
    return fc
      .array(
        fc.record({
          x1: fc.integer({ min: 0, max: 1000 }),
          y1: fc.integer({ min: 0, max: 1000 }),
          x2: fc.integer({ min: 0, max: 1000 }),
          y2: fc.integer({ min: 0, max: 1000 }),
        }),
        { minLength: config.count, maxLength: config.count },
      )
      .map(lines => {
        return {
          type: 'lines',
          data: lines.map(l => ({
            start_x: l.x1 / 10,
            start_y: l.y1 / 10,
            end_x: l.x2 / 10,
            end_y: l.y2 / 10,
          })),
        }
      })
  })
