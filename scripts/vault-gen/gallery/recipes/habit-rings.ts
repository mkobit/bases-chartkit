import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const HABITS = [
  { name: 'Move', base: 78, color: '#e0475b', radius: '92%', offset: -26 },
  { name: 'Read', base: 56, color: '#3f9b4f', radius: '72%', offset: 0 },
  { name: 'Rest', base: 64, color: '#2f8fc4', radius: '52%', offset: 26 },
] as const

// Each ring is a gauge that reads one note. A gauge ignores `encode` and reads
// its value from the first dimension.
const HABIT_RINGS_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Habit',
    HABITS.map(habit => habit.name),
  ),
  tooltip: { trigger: 'item' },
  series: HABITS.map(habit => ({
    type: 'gauge',
    name: habit.name,
    datasetId: toDatasetId(habit.name),
    radius: habit.radius,
    startAngle: 90,
    endAngle: -270,
    itemStyle: { color: habit.color },
    pointer: { show: false },
    progress: { show: true, roundCap: true, width: 24 },
    axisLine: { lineStyle: { width: 24, color: [[1, 'rgba(128, 128, 128, 0.2)']] } },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: { show: false },
    title: { show: false },
    detail: {
      offsetCenter: [0, habit.offset],
      fontSize: 16,
      color: habit.color,
      formatter: `${habit.name} {value}%`,
    },
    dimensions: ['note.Progress', 'note.Habit'],
  })),
})

export const habitRings = defineGalleryRecipe<readonly number[]>({
  id: 'habit-rings',
  sourceIds: ['gauge-ring'],
  categories: ['gauge'],
  description: 'Progress for three habits as rings around one center.',
  notePrefix: 'Habit',
  arbitrary: fc.array(fc.integer({ min: -9, max: 12 }), {
    minLength: HABITS.length,
    maxLength: HABITS.length,
  }),
  toRows: changes =>
    R.zip(HABITS, changes).map(([habit, change]) => ({
      Habit: habit.name,
      Progress: habit.base + change,
    })),
  view: {
    viewName: 'Habit rings',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: HABIT_RINGS_OPTION },
  },
})
