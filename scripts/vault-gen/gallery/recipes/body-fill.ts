import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// Original simple bottle silhouette drawn for this recipe.
const BOTTLE_PATH =
  'path://M40,0 L60,0 L60,12 L64,16 L76,30 L78,38 L78,94 Q78,100 72,100 L28,100 Q22,100 22,94 L22,38 L24,30 L36,16 L40,12 Z'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon 2', 'Tue 2', 'Wed 2'] as const

const BASE_PERCENTS = [72, 85, 64, 92, 78, 56, 88, 70, 95, 81] as const

const BODY_FILL_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis', axisPointer: { type: 'none' } },
  grid: { left: 48, right: 24, top: 36, bottom: 40 },
  xAxis: { type: 'category', axisTick: { show: false }, axisLine: { show: false } },
  yAxis: {
    type: 'value',
    min: 0,
    max: 100,
    axisLabel: { formatter: '{value}%' },
    splitLine: { lineStyle: { type: 'dashed' } },
  },
  series: [
    {
      name: 'Goal',
      type: 'pictorialBar',
      datasetId: 'bases',
      symbol: BOTTLE_PATH,
      symbolSize: ['62%', '100%'],
      symbolBoundingData: 100,
      silent: true,
      z: 5,
      itemStyle: { color: 'rgba(140, 155, 175, 0.22)' },
      encode: { x: 'note.Day', y: 'note.Percent' },
    },
    {
      name: 'Hydration',
      type: 'pictorialBar',
      datasetId: 'bases',
      symbol: BOTTLE_PATH,
      symbolSize: ['62%', '100%'],
      symbolClip: true,
      symbolBoundingData: 100,
      z: 10,
      itemStyle: { color: '#2b8cc4' },
      label: { show: true, position: 'top', formatter: '{@note.Percent}%', distance: 6 },
      encode: { x: 'note.Day', y: 'note.Percent', tooltip: 'note.Percent' },
    },
  ],
})

export const bodyFill = defineGalleryRecipe<readonly number[]>({
  id: 'body-fill',
  sourceIds: ['pictorialBar-body-fill'],
  categories: ['pictorialBar'],
  description:
    'Daily hydration goal filled from the bottom up inside an original bottle silhouette.',
  notePrefix: 'Hydration',
  arbitrary: fc.array(fc.integer({ min: -8, max: 5 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: changes =>
    R.zip(DAYS, changes).map(([day, change], index) => ({
      Day: day,
      Percent: Math.max(10, Math.min(100, (BASE_PERCENTS[index] ?? 75) + change)),
    })),
  view: {
    viewName: 'Hydration bottle fill',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: BODY_FILL_OPTION },
  },
})
