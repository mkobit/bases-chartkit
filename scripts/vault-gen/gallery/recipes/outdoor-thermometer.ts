import * as fc from 'fast-check'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// Two gauges show one note in two units. The inner scale has no pointer. A gauge
// ignores `encode` and reads its value from the first dimension.
const THERMOMETER_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  series: [
    {
      type: 'gauge',
      name: 'Celsius',
      datasetId: 'bases',
      min: -20,
      max: 50,
      splitNumber: 7,
      radius: '82%',
      itemStyle: { color: '#d1495b' },
      axisLine: { lineStyle: { width: 3, color: [[1, '#d1495b']] } },
      splitLine: { distance: -18, length: 18, lineStyle: { color: '#d1495b' } },
      axisTick: { distance: -12, length: 10, lineStyle: { color: '#d1495b' } },
      axisLabel: { distance: -36, color: '#d1495b', fontSize: 13 },
      pointer: { length: '92%', width: 7 },
      anchor: { show: true, size: 16 },
      title: { offsetCenter: [0, '-34%'], fontSize: 14 },
      detail: { offsetCenter: [0, '44%'], fontSize: 24, formatter: '{value} °C' },
      dimensions: ['note.Celsius', 'note.Place'],
    },
    {
      type: 'gauge',
      name: 'Fahrenheit',
      datasetId: 'bases',
      min: -4,
      max: 122,
      splitNumber: 7,
      radius: '80%',
      axisLine: { lineStyle: { width: 3, color: [[1, '#3d82cc']] } },
      splitLine: { distance: 0, length: 16, lineStyle: { color: '#3d82cc' } },
      axisTick: { distance: 0, length: 9, lineStyle: { color: '#3d82cc' } },
      axisLabel: { distance: 22, color: '#3d82cc', fontSize: 12 },
      pointer: { show: false },
      title: { show: false },
      detail: {
        offsetCenter: [0, '66%'],
        fontSize: 16,
        color: '#3d82cc',
        formatter: '{value} °F',
      },
      dimensions: ['formula.Fahrenheit', 'note.Place'],
    },
  ],
})

export const outdoorThermometer = defineGalleryRecipe<number>({
  id: 'outdoor-thermometer',
  sourceIds: ['gauge-barometer'],
  categories: ['gauge'],
  description: 'One temperature on two scales. A formula calculates the second unit.',
  notePrefix: 'Thermometer',
  arbitrary: fc.integer({ min: 12, max: 27 }),
  toRows: celsius => [{ Place: 'Garden', Celsius: celsius }],
  view: {
    viewName: 'Outdoor thermometer',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Fahrenheit: '(Celsius * 1.8 + 32).round(1)' },
    literalOptions: { echartsOption: THERMOMETER_OPTION },
  },
})
