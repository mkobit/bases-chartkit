import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)

const PROGRESS_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    progress: { show: true, width: 18, roundCap: true },
    axisLine: { roundCap: true, lineStyle: { width: 18 } },
    axisTick: { show: false },
    splitLine: { distance: 6, length: 10 },
    axisLabel: { distance: 28 },
    pointer: { length: '56%' },
    anchor: { show: true, showAbove: true, size: 18, itemStyle: { borderWidth: 6 } },
  },
}

export const readingGoal = defineGalleryRecipe<readonly number[]>({
  id: 'reading-goal',
  sourceIds: ['gauge-progress'],
  categories: ['gauge'],
  description: 'Books in this year against a goal of 50, with a solid arc for the progress.',
  notePrefix: 'Read',
  arbitrary: fc.array(fc.integer({ min: 1, max: 5 }), {
    minLength: MONTHS.length,
    maxLength: MONTHS.length,
  }),
  toRows: books =>
    R.zip(MONTHS, books).map(([month, count]) => ({
      Month: month,
      Books: count,
    })),
  view: {
    viewName: 'Reading goal',
    viewType: 'gauge-chart',
    propBindings: { yAxisProp: 'note.Books' },
    literalOptions: {
      aggregation: 'sum',
      minVal: 0,
      maxVal: 50,
      echartsOption: JSON.stringify(PROGRESS_OPTION, null, 2),
    },
  },
})
