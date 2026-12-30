import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const GOALS = [
  { name: 'Exercise', base: 72 },
  { name: 'Reading', base: 88 },
  { name: 'Savings', base: 54 },
  { name: 'Language', base: 41 },
  { name: 'Garden', base: 63 },
] as const

const GOAL_RINGS_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  polar: { center: ['50%', '50%'], radius: ['18%', '84%'] },
  angleAxis: {
    type: 'value',
    max: 100,
    startAngle: 90,
    axisLabel: { formatter: '{value}%' },
    splitLine: { show: false },
  },
  // The goal names go over the start of the rings.
  radiusAxis: {
    type: 'category',
    z: 10,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { interval: 0, margin: 16 },
  },
  series: [
    {
      type: 'bar',
      name: 'Progress (%)',
      datasetId: 'bases',
      coordinateSystem: 'polar',
      colorBy: 'data',
      roundCap: true,
      barWidth: '62%',
      showBackground: true,
      backgroundStyle: { color: 'rgba(128, 128, 128, 0.18)' },
      encode: { radius: 'note.Goal', angle: 'note.Progress', tooltip: 'note.Progress' },
    },
  ],
})

export const goalRings = defineGalleryRecipe<readonly number[]>({
  id: 'goal-rings',
  sourceIds: ['polar-roundCap'],
  categories: ['bar'],
  description: 'Progress for each yearly goal as a ring with round ends.',
  notePrefix: 'Goal',
  arbitrary: fc.array(fc.integer({ min: -12, max: 6 }), {
    minLength: GOALS.length,
    maxLength: GOALS.length,
  }),
  toRows: changes =>
    R.zip(GOALS, changes).map(([goal, change]) => ({
      Goal: goal.name,
      Progress: goal.base + change,
    })),
  view: {
    viewName: 'Goal rings',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: GOAL_RINGS_OPTION },
  },
})
