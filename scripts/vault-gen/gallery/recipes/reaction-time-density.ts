import * as fc from 'fast-check'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// The size of one cell on each axis.
const CELL = { width: 0.5, height: 18 }

const OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    {
      id: 'cells',
      fromDatasetId: 'bases',
      transform: {
        type: 'chartkit:hexbin',
        config: { x: 'note.Sleep', y: 'note.Reaction', ...CELL },
      },
    },
  ],
  tooltip: { trigger: 'item' },
  grid: { top: 30, right: 110, bottom: 60, left: 64 },
  xAxis: {
    type: 'value',
    name: 'Sleep (hours)',
    nameLocation: 'middle',
    nameGap: 28,
    min: 3,
    max: 11,
  },
  yAxis: {
    type: 'value',
    name: 'Reaction time (ms)',
    nameLocation: 'middle',
    nameGap: 44,
    min: 180,
    max: 400,
  },
  visualMap: {
    type: 'continuous',
    dimension: 'Count',
    min: 1,
    max: 16,
    right: 14,
    top: 'middle',
    calculable: true,
    inRange: { color: ['#cfe3f7', '#4a90d0', '#0f3b70'] },
  },
  series: [
    {
      type: 'custom',
      name: 'Results',
      datasetId: 'cells',
      renderItem: 'chartkit:hexagon',
      itemPayload: CELL,
      encode: { x: 'note.Sleep', y: 'note.Reaction', tooltip: 'Count' },
    },
  ],
})

export const reactionTimeDensity = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'reaction-time-density',
  sourceIds: ['custom-hexbin'],
  categories: ['custom', 'scatter'],
  description:
    'Many test results in hexagon cells, with a color for the number of results in each cell.',
  notePrefix: 'Reaction test',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), { minLength: 6, maxLength: 6 }),
    { minLength: 260, maxLength: 260 },
  ),
  toRows: changes =>
    changes.map(([a = 0, b = 0, c = 0, d = 0, e = 0, f = 0]) => {
      // The sum of some changes gives more results near the middle than at the ends.
      const hours = 7 + (a + b + c) / 90
      return {
        Sleep: Math.round(hours * 10) / 10,
        Reaction: Math.round(290 - (hours - 7) * 16 + (d + e + f) / 4.5),
      }
    }),
  view: {
    viewName: 'Reaction time density',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
