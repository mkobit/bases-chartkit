import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const SUBSCRIPTIONS = [
  { name: 'Photo and video storage', base: 36 },
  { name: 'Daily newspaper', base: 48 },
  { name: 'Music for the family', base: 27 },
  { name: 'Language lessons', base: 22 },
  { name: 'Password manager', base: 14 },
  { name: 'Online drawing course', base: 31 },
  { name: 'Weather radar', base: 9 },
  { name: 'Public radio membership', base: 18 },
] as const

const LABEL_EDGE_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    radius: ['32%', '62%'],
    // Puts all labels in two columns at the edges of the chart.
    label: {
      alignTo: 'edge',
      edgeDistance: 24,
      minMargin: 5,
      lineHeight: 17,
      formatter: '{b}\n${@value}',
    },
    labelLine: { length: 16, length2: 0, maxSurfaceAngle: 80 },
  },
}

export const subscriptionCosts = defineGalleryRecipe<readonly number[]>({
  id: 'subscription-costs',
  sourceIds: ['pie-alignTo'],
  categories: ['pie'],
  description: 'Yearly subscription costs, with the labels in two columns at the edges.',
  notePrefix: 'Subscription',
  arbitrary: fc.array(fc.integer({ min: -4, max: 6 }), {
    minLength: SUBSCRIPTIONS.length,
    maxLength: SUBSCRIPTIONS.length,
  }),
  toRows: changes =>
    R.zip(SUBSCRIPTIONS, changes).map(([subscription, change]) => ({
      Subscription: subscription.name,
      Cost: subscription.base + change,
    })),
  view: {
    viewName: 'Subscription costs',
    viewType: 'pie-chart',
    propBindings: { xAxisProp: 'note.Subscription', yAxisProp: 'note.Cost' },
    literalOptions: { echartsOption: JSON.stringify(LABEL_EDGE_OPTION, null, 2) },
  },
})
