import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const WEEKDAYS = [
  { name: 'Mon', base: 7400 },
  { name: 'Tue', base: 8900 },
  { name: 'Wed', base: 6800 },
  { name: 'Thu', base: 9600 },
  { name: 'Fri', base: 8100 },
  { name: 'Sat', base: 12_300 },
  { name: 'Sun', base: 10_200 },
] as const

const RADIAL_LABEL_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    label: {
      show: true,
      position: 'insideEnd',
      formatter: '{@y}',
      color: '#ffffff',
      textBorderColor: '#1c1c1c',
      textBorderWidth: 2,
    },
  },
}

export const stepsByWeekday = defineGalleryRecipe<readonly number[]>({
  id: 'steps-by-weekday',
  sourceIds: ['bar-polar-label-radial'],
  categories: ['bar'],
  description: 'Average steps for each weekday on a polar axis, with the value in each bar.',
  notePrefix: 'Steps',
  arbitrary: fc.array(fc.integer({ min: -12, max: 14 }), {
    minLength: WEEKDAYS.length,
    maxLength: WEEKDAYS.length,
  }),
  toRows: changes =>
    R.zip(WEEKDAYS, changes).map(([weekday, change]) => ({
      Weekday: weekday.name,
      Steps: weekday.base + change * 50,
    })),
  view: {
    viewName: 'Steps by weekday',
    viewType: 'radial-bar-chart',
    propBindings: { xAxisProp: 'note.Weekday', yAxisProp: 'note.Steps' },
    literalOptions: { echartsOption: JSON.stringify(RADIAL_LABEL_OPTION, null, 2) },
  },
})
