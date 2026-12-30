import * as fc from 'fast-check'
import * as R from 'remeda'
import { toTrendOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const RIDES = R.range(0, 40)

export const rideDistanceAndTime = defineGalleryRecipe<readonly number[]>({
  id: 'ride-distance-and-time',
  sourceIds: ['scatter-linear-regression'],
  categories: ['scatter'],
  description: 'Bike rides with a straight trend line and its formula.',
  notePrefix: 'Ride',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: RIDES.length,
    maxLength: RIDES.length,
  }),
  toRows: changes =>
    R.zip(RIDES, changes).map(([ride, change]) => {
      const distance = 6 + ((ride * 17) % 41) * 1.3
      return {
        Distance: Math.round(distance * 10) / 10,
        Duration: Math.round(8 + distance * 2.7 + (change / 100) * (6 + distance / 4)),
      }
    }),
  view: {
    viewName: 'Ride distance and time',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: {
      echartsOption: toTrendOption({
        x: { key: 'note.Distance', title: 'Distance (km)' },
        y: { key: 'note.Duration', title: 'Duration (min)' },
        method: 'linear',
        name: 'Trend',
        color: '#c05a1c',
      }),
    },
  },
})
