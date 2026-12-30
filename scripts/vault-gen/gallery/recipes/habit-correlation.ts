import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const HABITS = ['Sleep', 'Movement', 'Reading', 'Planning', 'Hydration', 'Focus'] as const

const HABIT_CORRELATION_OPTION = `dataset:
  - id: bases
matrix:
  left: 96
  right: 24
  top: 56
  bottom: 88
  x:
    data: ['Sleep', 'Movement', 'Reading', 'Planning', 'Hydration', 'Focus']
  y:
    data: ['Sleep', 'Movement', 'Reading', 'Planning', 'Hydration', 'Focus']
tooltip:
  trigger: item
visualMap:
  type: continuous
  min: -1
  max: 1
  dimension: note.Correlation
  calculable: true
  orient: horizontal
  left: center
  bottom: 8
  inRange:
    color: ['#2166ac', '#f7f7f7', '#b2182b']
series:
  - type: heatmap
    coordinateSystem: matrix
    datasetId: bases
    label: { show: true, formatter: '{@note.Correlation}', color: '#182437', backgroundColor: '#fff', borderRadius: 3, padding: [2, 4] }
    itemStyle: { borderColor: '#ffffff', borderWidth: 1 }
    encode:
      x: note.HabitX
      y: note.HabitY
      value: note.Correlation
      tooltip: [note.HabitX, note.HabitY, note.Correlation]`

export const habitCorrelation = defineGalleryRecipe<readonly number[]>({
  id: 'habit-correlation',
  sourceIds: ['matrix-correlation-heatmap'],
  categories: ['matrix', 'heatmap'],
  description:
    'A triangular correlation matrix for everyday habits, with a diverging scale centered on zero.',
  notePrefix: 'Pair',
  arbitrary: fc.array(fc.integer({ min: -85, max: 85 }), {
    minLength: (HABITS.length * (HABITS.length + 1)) / 2,
    maxLength: (HABITS.length * (HABITS.length + 1)) / 2,
  }),
  toRows: values =>
    R.range(0, HABITS.length).flatMap(xIndex =>
      R.range(0, xIndex + 1).map(yIndex => {
        const valueIndex = (xIndex * (xIndex + 1)) / 2 + yIndex
        return {
          HabitX: HABITS[xIndex] ?? '',
          HabitY: HABITS[yIndex] ?? '',
          Correlation:
            xIndex === yIndex ? 1 : valueIndex === 1 ? 0 : (values[valueIndex] ?? 0) / 100,
        }
      }),
    ),
  view: {
    viewName: 'Habit correlation',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: HABIT_CORRELATION_OPTION },
  },
})
