import * as fc from 'fast-check'
export {
  graphChartArbitrary,
  type GraphLinkSample,
  type GraphSample,
  type NetworkZone,
} from './graph'

/**
 * Data for the sankey chart: visits that move through a website in one week.
 * For each page, the visits in and out are equal. The flows go from 70 to
 * 9,280 visits, so that large and small flows look different.
 */
export const sankeyChartArbitrary = fc.constant({
  type: 'sankey',
  data: [
    { source: 'Homepage', target: 'Product Page', users: 6500 },
    { source: 'Homepage', target: 'Blog', users: 900 },
    { source: 'Homepage', target: 'Exit', users: 2300 },
    { source: 'Organic Search', target: 'Homepage', users: 9000 },
    { source: 'Organic Search', target: 'Blog', users: 5200 },
    { source: 'Social Media', target: 'Homepage', users: 700 },
    { source: 'Ad Campaign', target: 'Product Page', users: 4800 },
    { source: 'Newsletter', target: 'Blog', users: 650 },
    { source: 'Newsletter', target: 'Product Page', users: 350 },
    { source: 'Blog', target: 'Product Page', users: 1150 },
    { source: 'Blog', target: 'Sign-up', users: 240 },
    { source: 'Blog', target: 'Exit', users: 5360 },
    { source: 'Product Page', target: 'Cart', users: 3100 },
    { source: 'Product Page', target: 'Wishlist', users: 420 },
    { source: 'Product Page', target: 'Exit', users: 9280 },
    { source: 'Cart', target: 'Checkout', users: 1900 },
    { source: 'Cart', target: 'Exit', users: 1200 },
    { source: 'Checkout', target: 'Purchase', users: 1640 },
    { source: 'Checkout', target: 'Payment Error', users: 70 },
    { source: 'Checkout', target: 'Exit', users: 190 },
  ],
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

// Two depots and the stops that each depot supplies, in kilometers from the
// southwest corner of the city.
const DEPOT_NORTH = { x: 16, y: 30 }
const DEPOT_SOUTH = { x: 34, y: 12 }
const DELIVERY_STOPS = [
  { depot: DEPOT_NORTH, x: 4, y: 37, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 9, y: 41, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 21, y: 42, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 31, y: 39, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 3, y: 24, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 7, y: 15, vehicle: 'Van' },
  { depot: DEPOT_NORTH, x: 13, y: 33, vehicle: 'Bike' },
  { depot: DEPOT_NORTH, x: 18, y: 34, vehicle: 'Bike' },
  { depot: DEPOT_NORTH, x: 20, y: 28, vehicle: 'Bike' },
  { depot: DEPOT_NORTH, x: 14, y: 25, vehicle: 'Bike' },
  { depot: DEPOT_NORTH, x: 11, y: 29, vehicle: 'Bike' },
  { depot: DEPOT_SOUTH, x: 47, y: 4, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 52, y: 14, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 49, y: 24, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 39, y: 28, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 22, y: 3, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 19, y: 10, vehicle: 'Van' },
  { depot: DEPOT_SOUTH, x: 37, y: 16, vehicle: 'Bike' },
  { depot: DEPOT_SOUTH, x: 39, y: 10, vehicle: 'Bike' },
  { depot: DEPOT_SOUTH, x: 35, y: 7, vehicle: 'Bike' },
  { depot: DEPOT_SOUTH, x: 30, y: 15, vehicle: 'Bike' },
  { depot: DEPOT_SOUTH, x: 29, y: 9, vehicle: 'Bike' },
]

/**
 * Data for the lines chart: one delivery route from a depot to each stop, and
 * one supply route between the two depots.
 */
export const linesChartArbitrary = fc.constant({
  type: 'lines',
  data: [
    ...DELIVERY_STOPS.map(stop => ({
      start_x: stop.depot.x,
      start_y: stop.depot.y,
      end_x: stop.x,
      end_y: stop.y,
      vehicle: stop.vehicle,
    })),
    {
      start_x: DEPOT_NORTH.x,
      start_y: DEPOT_NORTH.y,
      end_x: DEPOT_SOUTH.x,
      end_y: DEPOT_SOUTH.y,
      vehicle: 'Truck',
    },
  ],
})
