import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-04-05')
const RIDES = R.range(0, 20)

const SPEED_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    center: ['50%', '66%'],
    radius: '96%',
    startAngle: 180,
    endAngle: 0,
    splitNumber: 6,
    itemStyle: { color: '#2f8fc4' },
    progress: { show: true, roundCap: true, width: 18 },
    pointer: { length: '66%', width: 10 },
    axisLine: { roundCap: true, lineStyle: { width: 18 } },
    axisLabel: { distance: 28 },
    title: { show: false },
    detail: {
      offsetCenter: [0, '30%'],
      // `{value}` is the value. `number` and `unit` are the names of two styles.
      formatter: '{number|{value}}{unit|km/h}',
      rich: {
        number: { fontSize: 42, fontWeight: 'bold' },
        unit: { fontSize: 16, color: '#808080', padding: [0, 0, -14, 8] },
      },
    },
  },
}

export const topRideSpeed = defineGalleryRecipe<readonly number[]>({
  id: 'top-ride-speed',
  sourceIds: ['gauge-speed'],
  categories: ['gauge', 'rich'],
  description: 'The highest speed of all rides on a half dial, with a small unit label.',
  notePrefix: 'Ride',
  arbitrary: fc.array(fc.integer({ min: -7, max: 9 }), {
    minLength: RIDES.length,
    maxLength: RIDES.length,
  }),
  toRows: changes =>
    R.zip(RIDES, changes).map(([ride, change]) => ({
      Date: START_DAY.add({ days: 5 * ride }),
      TopSpeed: Math.round(33 + 6 * Math.sin(ride / 3)) + change,
    })),
  view: {
    viewName: 'Top ride speed',
    viewType: 'gauge-chart',
    propBindings: { yAxisProp: 'note.TopSpeed' },
    literalOptions: {
      aggregation: 'max',
      minVal: 0,
      maxVal: 60,
      echartsOption: JSON.stringify(SPEED_OPTION, null, 2),
    },
  },
})
