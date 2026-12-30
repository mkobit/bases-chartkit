import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-06-02')
const DAYS = R.range(0, 14)

const BACKGROUND_OPTION = {
  yAxis: { max: 3000, interval: 500 },
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    colorBy: 'series',
    itemStyle: { color: '#2f8fc4', borderRadius: [4, 4, 0, 0] },
    showBackground: true,
    backgroundStyle: { color: 'rgba(128, 128, 128, 0.18)', borderRadius: [4, 4, 0, 0] },
  },
}

export const waterIntake = defineGalleryRecipe<readonly number[]>({
  id: 'water-intake',
  sourceIds: ['bar-background'],
  categories: ['bar'],
  description: 'Daily water intake. The background of each bar shows the 3,000 mL goal.',
  notePrefix: 'Water',
  arbitrary: fc.array(fc.integer({ min: 9, max: 28 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: amounts =>
    R.zip(DAYS, amounts).map(([day, amount]) => ({
      Date: START_DAY.add({ days: day }),
      Intake: amount * 100,
    })),
  view: {
    viewName: 'Water intake',
    viewType: 'bar-chart',
    propBindings: { xAxisProp: 'formula.Day', yAxisProp: 'note.Intake' },
    formulas: { Day: 'Date.format("MM-DD")' },
    literalOptions: {
      xAxisLabel: 'Day',
      yAxisLabel: 'Water (mL)',
      echartsOption: JSON.stringify(BACKGROUND_OPTION, null, 2),
    },
  },
})
