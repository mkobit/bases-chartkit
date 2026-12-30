import * as fc from 'fast-check'
import * as R from 'remeda'
import { toTrendOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 37)

export const savingsGrowth = defineGalleryRecipe<readonly number[]>({
  id: 'savings-growth',
  sourceIds: ['scatter-exponential-regression'],
  categories: ['scatter'],
  description:
    'A savings balance that grows by a percentage each month, with an exponential trend.',
  notePrefix: 'Balance',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: MONTHS.length,
    maxLength: MONTHS.length,
  }),
  toRows: changes =>
    R.zip(MONTHS, changes).map(([month, change]) => ({
      Month: month,
      Balance: Math.round(420 * Math.exp(0.062 * month) * (1 + change / 900)),
    })),
  view: {
    viewName: 'Savings growth',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: {
      echartsOption: toTrendOption({
        x: { key: 'note.Month', title: 'Months since the start' },
        y: { key: 'note.Balance', title: 'Balance ($)' },
        method: 'exponential',
        name: 'Trend',
        color: '#2f8a52',
      }),
    },
  },
})
