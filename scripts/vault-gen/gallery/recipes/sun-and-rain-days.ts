import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const KINDS = [
  { name: 'Sunny', base: 11, summer: 8 },
  { name: 'Rainy', base: 7, summer: -5 },
] as const

const MARKERS_OPTION = {
  grid: { right: 64 },
  // The entry has no `type`, so it changes every series and keeps the data.
  series: {
    markPoint: {
      symbolSize: 42,
      data: [
        { type: 'max', name: 'Most days' },
        { type: 'min', name: 'Fewest days' },
      ],
    },
    markLine: { symbol: 'none', data: [{ type: 'average', name: 'Average' }] },
  },
}

export const sunAndRainDays = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'sun-and-rain-days',
  sourceIds: ['bar1'],
  categories: ['bar'],
  description: 'Sunny and rainy days for each month, with the average and the extreme values.',
  notePrefix: 'Days',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -2, max: 3 }), {
      minLength: KINDS.length,
      maxLength: KINDS.length,
    }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: changes =>
    R.zip(MONTHS, changes).flatMap(([month, monthChanges], monthIndex) =>
      KINDS.map((kind, index) => ({
        Month: month,
        Weather: kind.name,
        Days: Math.round(
          kind.base -
            kind.summer * Math.cos((monthIndex / 12) * 2 * Math.PI) * 0.6 +
            (monthChanges[index] ?? 0),
        ),
      })),
    ),
  view: {
    viewName: 'Sun and rain days',
    viewType: 'bar-chart',
    propBindings: {
      xAxisProp: 'note.Month',
      yAxisProp: 'note.Days',
      seriesProp: 'note.Weather',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Month',
      yAxisLabel: 'Days',
      echartsOption: JSON.stringify(MARKERS_OPTION, null, 2),
    },
  },
})
