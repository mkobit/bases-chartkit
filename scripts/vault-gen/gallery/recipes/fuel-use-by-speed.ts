import * as fc from 'fast-check'
import * as R from 'remeda'
import { toTrendOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const TRIPS = R.range(0, 44)

export const fuelUseBySpeed = defineGalleryRecipe<readonly number[]>({
  id: 'fuel-use-by-speed',
  sourceIds: ['scatter-polynomial-regression'],
  categories: ['scatter'],
  description:
    'Fuel use has a lowest point at a medium speed, so the trend is a curve of order two.',
  notePrefix: 'Trip',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: TRIPS.length,
    maxLength: TRIPS.length,
  }),
  toRows: changes =>
    R.zip(TRIPS, changes).map(([trip, change]) => {
      const speed = 28 + ((trip * 13) % 45) * 2.4
      return {
        Speed: Math.round(speed),
        Fuel: Math.round((5.1 + 0.0011 * (speed - 76) ** 2 + change / 170) * 10) / 10,
      }
    }),
  view: {
    viewName: 'Fuel use by speed',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: {
      echartsOption: toTrendOption({
        x: { key: 'note.Speed', title: 'Average speed (km/h)' },
        y: { key: 'note.Fuel', title: 'Fuel use (l/100 km)' },
        method: 'polynomial',
        name: 'Trend',
        color: '#a55fc0',
      }),
    },
  },
})
