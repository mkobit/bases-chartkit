import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const START = Temporal.PlainDateTime.from('2025-11-08T16:00')
const READINGS = R.range(0, 16)

const THERMOMETER_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    center: ['50%', '62%'],
    radius: '88%',
    startAngle: 200,
    endAngle: -20,
    splitNumber: 6,
    itemStyle: { color: '#e2694a' },
    pointer: { show: false },
    progress: { show: true, width: 30 },
    axisLine: { lineStyle: { width: 30 } },
    // Negative distances put the scale outside the arc.
    axisTick: { distance: -42, length: 6, splitNumber: 5 },
    splitLine: { distance: -48, length: 12 },
    axisLabel: { distance: -26, fontSize: 13 },
    title: { show: false },
    detail: { offsetCenter: [0, '-8%'], fontSize: 44, formatter: '{value} °C' },
  },
}

export const ovenTemperature = defineGalleryRecipe<readonly number[]>({
  id: 'oven-temperature',
  sourceIds: ['gauge-temperature'],
  categories: ['gauge'],
  description: 'The last oven reading as a thick arc, with the scale outside the arc.',
  notePrefix: 'Oven',
  arbitrary: fc.array(fc.integer({ min: -4, max: 5 }), {
    minLength: READINGS.length,
    maxLength: READINGS.length,
  }),
  toRows: changes =>
    R.zip(READINGS, changes).map(([reading, change]) => ({
      Time: START.add({ minutes: 5 * reading }),
      Temperature: Math.round(22 + 198 * (1 - Math.exp(-reading / 4))) + change,
    })),
  view: {
    viewName: 'Oven temperature',
    viewType: 'gauge-chart',
    propBindings: { yAxisProp: 'note.Temperature' },
    literalOptions: {
      aggregation: 'last',
      minVal: 0,
      maxVal: 300,
      echartsOption: JSON.stringify(THERMOMETER_OPTION, null, 2),
    },
  },
})
