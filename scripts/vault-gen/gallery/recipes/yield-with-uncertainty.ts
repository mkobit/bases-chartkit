import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const PLOTS = [
  { name: 'North bed', base: 9.2 },
  { name: 'South bed', base: 12.8 },
  { name: 'Greenhouse', base: 15.1 },
  { name: 'Terrace', base: 7.4 },
  { name: 'Raised box', base: 10.6 },
  { name: 'Old field', base: 6.3 },
  { name: 'Hill side', base: 8.1 },
] as const

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { bottom: 4 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { top: 40, right: 30, bottom: 92, left: 56 },
  xAxis: { type: 'category', axisLabel: { interval: 0, rotate: 35 } },
  yAxis: { type: 'value', name: 'Harvest (kg)' },
  series: [
    {
      type: 'bar',
      name: 'Average',
      datasetId: 'bases',
      barWidth: '55%',
      itemStyle: { opacity: 0.75 },
      encode: { x: 'note.Plot', y: 'note.Average' },
    },
    {
      type: 'custom',
      name: 'Lowest to highest',
      datasetId: 'bases',
      renderItem: 'chartkit:errorBar',
      itemPayload: { capWidth: 16 },
      itemStyle: { color: '#d9822b' },
      z: 3,
      encode: { x: 'note.Plot', y: ['note.Low', 'note.High'] },
    },
  ],
})

export const yieldWithUncertainty = defineGalleryRecipe<readonly number[]>({
  id: 'yield-with-uncertainty',
  sourceIds: ['custom-error-bar'],
  categories: ['custom', 'bar'],
  description: 'The average harvest of each plot, with a bar for the lowest and highest result.',
  notePrefix: 'Plot',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: PLOTS.length,
    maxLength: PLOTS.length,
  }),
  toRows: changes =>
    R.zip(PLOTS, changes).map(([plot, change], index) => {
      const average = Math.round((plot.base + change / 60) * 10) / 10
      const spread = 0.8 + ((index * 5) % 4) * 0.45
      return {
        Plot: plot.name,
        Average: average,
        Low: Math.round((average - spread) * 10) / 10,
        High: Math.round((average + spread * 1.2) * 10) / 10,
      }
    }),
  view: {
    viewName: 'Yield with uncertainty',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
