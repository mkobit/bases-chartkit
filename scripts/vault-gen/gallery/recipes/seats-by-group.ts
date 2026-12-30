import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const GROUPS = [
  { name: 'Residents', base: 34 },
  { name: 'Shop owners', base: 21 },
  { name: 'Schools', base: 14 },
  { name: 'Clubs', base: 11 },
  { name: 'City staff', base: 8 },
] as const

const HALF_DONUT_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    radius: ['55%', '95%'],
    center: ['50%', '74%'],
    startAngle: 180,
    endAngle: 360,
    itemStyle: { borderRadius: 4 },
    label: {
      position: 'inner',
      formatter: '{@value}',
      color: '#ffffff',
      textBorderColor: '#1c1c1c',
      textBorderWidth: 2,
    },
    labelLine: { show: false },
  },
}

export const seatsByGroup = defineGalleryRecipe<readonly number[]>({
  id: 'seats-by-group',
  sourceIds: ['pie-half-donut'],
  categories: ['pie'],
  description: 'Council seats for each group in a half donut.',
  notePrefix: 'Seat',
  arbitrary: fc.array(fc.integer({ min: -3, max: 4 }), {
    minLength: GROUPS.length,
    maxLength: GROUPS.length,
  }),
  toRows: changes =>
    R.zip(GROUPS, changes).map(([group, change]) => ({
      Group: group.name,
      Seats: group.base + change,
    })),
  view: {
    viewName: 'Seats by group',
    viewType: 'pie-chart',
    propBindings: { xAxisProp: 'note.Group', yAxisProp: 'note.Seats' },
    literalOptions: {
      showLegend: true,
      echartsOption: JSON.stringify(HALF_DONUT_OPTION, null, 2),
    },
  },
})
