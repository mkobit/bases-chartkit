import * as fc from 'fast-check'

/**
 * Data for the bullet chart. All values are a percentage of the goal for the
 * quarter, so that metrics with different units can use one axis.
 */
const KPI_RESULTS = [
  { metric: 'Revenue', value: 104, target: 100, rangeLow: 60, rangeMid: 85, rangeHigh: 120 },
  { metric: 'New customers', value: 78, target: 95, rangeLow: 50, rangeMid: 80, rangeHigh: 120 },
  { metric: 'Retention', value: 96, target: 98, rangeLow: 70, rangeMid: 90, rangeHigh: 120 },
  { metric: 'Satisfaction', value: 91, target: 85, rangeLow: 55, rangeMid: 75, rangeHigh: 120 },
  { metric: 'Uptime', value: 99, target: 99, rangeLow: 80, rangeMid: 95, rangeHigh: 120 },
  { metric: 'Response time', value: 64, target: 90, rangeLow: 45, rangeMid: 70, rangeHigh: 120 },
  { metric: 'Fulfillment', value: 88, target: 92, rangeLow: 60, rangeMid: 82, rangeHigh: 120 },
  { metric: 'Engagement', value: 73, target: 80, rangeLow: 40, rangeMid: 65, rangeHigh: 120 },
]

export const bulletChartArbitrary = fc.constant({ type: 'bullet', data: KPI_RESULTS })
