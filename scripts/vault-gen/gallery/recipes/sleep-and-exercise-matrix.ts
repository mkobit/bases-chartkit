import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const DAYS = R.range(0, 24).map(day => `2025-04-${String(day + 1).padStart(2, '0')}`)

const MATRIX_OPTION = `dataset:
  - id: bases
color: ['#7656d8', '#1274c4', '#008573', '#ba661b']
grid:
  - { left: '8%', top: '10%', width: '38%', height: '31%', containLabel: true }
  - { right: '8%', top: '10%', width: '38%', height: '31%', containLabel: true }
  - { left: '8%', bottom: '11%', width: '38%', height: '31%', containLabel: true }
  - { right: '8%', bottom: '11%', width: '38%', height: '31%', containLabel: true }
xAxis:
  - { type: value, gridIndex: 0, nameLocation: middle, nameGap: 32, scale: true, name: 'Sleep (hours)' }
  - { type: value, gridIndex: 1, nameLocation: middle, nameGap: 32, scale: true, name: 'Sleep (hours)' }
  - { type: value, gridIndex: 2, nameLocation: middle, nameGap: 32, scale: true, name: 'Exercise (minutes)' }
  - { type: value, gridIndex: 3, nameLocation: middle, nameGap: 32, scale: true, name: 'Resting pulse' }
yAxis:
  - { type: value, gridIndex: 0, name: 'Exercise (minutes)' }
  - { type: value, gridIndex: 1, name: 'Mood score' }
  - { type: value, gridIndex: 2, name: 'Mood score' }
  - { type: value, gridIndex: 3, name: 'Sleep (hours)' }
tooltip: { trigger: item }
series:
  - type: scatter
    name: Sleep and exercise
    xAxisIndex: 0
    yAxisIndex: 0
    symbolSize: 9
    itemStyle: { opacity: 1 }
    encode: { x: note.SleepHours, y: note.ExerciseMinutes, tooltip: [note.Day, note.SleepHours, note.ExerciseMinutes] }
  - type: scatter
    name: Sleep and mood
    xAxisIndex: 1
    yAxisIndex: 1
    symbolSize: 9
    itemStyle: { opacity: 1 }
    encode: { x: note.SleepHours, y: note.MoodScore, tooltip: [note.Day, note.SleepHours, note.MoodScore] }
  - type: scatter
    name: Exercise and mood
    xAxisIndex: 2
    yAxisIndex: 2
    symbolSize: 9
    itemStyle: { opacity: 1 }
    encode: { x: note.ExerciseMinutes, y: note.MoodScore, tooltip: [note.Day, note.ExerciseMinutes, note.MoodScore] }
  - type: scatter
    name: Pulse and sleep
    xAxisIndex: 3
    yAxisIndex: 3
    symbolSize: 9
    itemStyle: { opacity: 1 }
    encode: { x: note.RestingPulse, y: note.SleepHours, tooltip: [note.Day, note.RestingPulse, note.SleepHours] }`

export const sleepAndExerciseMatrix = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'sleep-and-exercise-matrix',
  sourceIds: ['dataset-encode1'],
  categories: ['dataset', 'scatter'],
  description: 'A 2 by 2 scatter matrix compares sleep, exercise, mood, and resting pulse.',
  notePrefix: 'Session',
  arbitrary: fc.array(fc.array(fc.integer({ min: -2, max: 2 }), { minLength: 4, maxLength: 4 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: changes =>
    R.zip(DAYS, changes).map(([day, offsets], index) => ({
      Day: day,
      SleepHours: Math.max(5, Math.min(9, Math.round(7 + Math.sin(index / 3) + (offsets[0] ?? 0)))),
      ExerciseMinutes: Math.max(
        10,
        Math.min(75, Math.round(38 + 18 * Math.sin(index / 4) + (offsets[1] ?? 0) * 4)),
      ),
      MoodScore: Math.max(
        3,
        Math.min(9, Math.round(6 + 2 * Math.sin(index / 5) + (offsets[2] ?? 0))),
      ),
      RestingPulse: Math.max(
        55,
        Math.min(85, Math.round(69 - 7 * Math.sin(index / 4) + (offsets[3] ?? 0) * 2)),
      ),
    })),
  view: {
    viewName: 'Sleep and exercise matrix',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: MATRIX_OPTION },
  },
})
