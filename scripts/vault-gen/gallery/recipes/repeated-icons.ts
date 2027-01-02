import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// Original five-point star icon drawn for this recipe.
const STAR_PATH =
  'path://M10,1 L12.6,7.1 L19.2,7.6 L14.2,11.9 L15.7,18.4 L10,14.9 L4.3,18.4 L5.8,11.9 L0.8,7.6 L7.4,7.1 Z'

const HABITS = [
  { name: 'Morning walk', percent: 88 },
  { name: 'Reading', percent: 76 },
  { name: 'Stretching', percent: 64 },
  { name: 'Journaling', percent: 52 },
  { name: 'Cooking', percent: 84 },
  { name: 'Hydration', percent: 92 },
  { name: 'Meditation', percent: 48 },
  { name: 'Focus block', percent: 72 },
  { name: 'Sleep goal', percent: 80 },
  { name: 'Sketching', percent: 40 },
] as const

const REPEATED_ICONS_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis', axisPointer: { type: 'none' } },
  grid: { left: 104, right: 56, top: 24, bottom: 32 },
  xAxis: {
    type: 'value',
    min: 0,
    max: 100,
    axisLabel: { formatter: '{value}%' },
    splitLine: { show: false },
  },
  yAxis: {
    type: 'category',
    inverse: true,
    axisTick: { show: false },
    axisLine: { show: false },
  },
  series: [
    {
      name: 'Target',
      type: 'pictorialBar',
      datasetId: 'bases',
      symbol: STAR_PATH,
      symbolRepeat: true,
      symbolSize: [18, 18],
      symbolMargin: 4,
      symbolBoundingData: 100,
      silent: true,
      z: 5,
      itemStyle: { color: 'rgba(140, 155, 175, 0.22)' },
      encode: { x: 'note.Percent', y: 'note.Habit' },
    },
    {
      name: 'Completed',
      type: 'pictorialBar',
      datasetId: 'bases',
      symbol: STAR_PATH,
      symbolRepeat: true,
      symbolClip: true,
      symbolSize: [18, 18],
      symbolMargin: 4,
      symbolBoundingData: 100,
      z: 10,
      itemStyle: { color: '#d99026' },
      label: { show: true, position: 'right', formatter: '{@note.Percent}%', distance: 10 },
      encode: { x: 'note.Percent', y: 'note.Habit', tooltip: 'note.Percent' },
    },
  ],
})

export const repeatedIcons = defineGalleryRecipe<readonly number[]>({
  id: 'repeated-icons',
  sourceIds: ['pictorialBar-spirit'],
  categories: ['pictorialBar'],
  description:
    'Habit completion shown as a row of repeated star icons clipped at each value over a faint target row.',
  notePrefix: 'Habit',
  arbitrary: fc.array(fc.integer({ min: -8, max: 8 }), {
    minLength: HABITS.length,
    maxLength: HABITS.length,
  }),
  toRows: changes =>
    R.zip(HABITS, changes).map(([habit, change]) => ({
      Habit: habit.name,
      Percent: Math.max(10, Math.min(100, habit.percent + change)),
    })),
  view: {
    viewName: 'Repeated habit icons',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: REPEATED_ICONS_OPTION },
  },
})
