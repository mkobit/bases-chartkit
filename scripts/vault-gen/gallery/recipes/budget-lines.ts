import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const BUDGET_YEARS = ['Budget 2024', 'Budget 2025'] as const
const LINES = [
  ['Rent', 18_400],
  ['Groceries', 6_900],
  ['Insurance', 3_600],
  ['Childcare', 9_800],
  ['Car', 4_300],
  ['Fuel', 1_750],
  ['Public transport', 640],
  ['Electricity', 1_320],
  ['Water', 480],
  ['Heating', 1_610],
  ['Internet', 540],
  ['Phones', 720],
  ['Restaurants', 2_150],
  ['Clothing', 1_280],
  ['Health care', 1_940],
  ['Dentist', 610],
  ['Pharmacy', 390],
  ['Gifts', 830],
  ['Holidays', 5_200],
  ['Books', 420],
  ['Streaming', 310],
  ['Sports', 960],
  ['Repairs', 1_480],
  ['Furniture', 2_300],
] as const

const ZOOM_OPTION = {
  grid: { left: 84, right: 76, bottom: 52 },
  tooltip: { axisPointer: { type: 'shadow' } },
  dataZoom: [
    { type: 'slider', xAxisIndex: 0, start: 0, end: 50, bottom: 10, height: 22, showDetail: false },
    { type: 'inside', xAxisIndex: 0, start: 0, end: 50 },
    // `filterMode: empty` keeps the categories of bars that are out of range.
    {
      type: 'slider',
      yAxisIndex: 0,
      filterMode: 'empty',
      right: 14,
      width: 22,
      showDataShadow: false,
      showDetail: false,
    },
  ],
}

export const budgetLines = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'budget-lines',
  sourceIds: ['mix-zoom-on-value'],
  categories: ['bar', 'dataZoom'],
  description: 'Two budget years for many categories, with a zoom control on each axis.',
  notePrefix: 'Budget',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -18, max: 24 }), {
      minLength: BUDGET_YEARS.length,
      maxLength: BUDGET_YEARS.length,
    }),
    { minLength: LINES.length, maxLength: LINES.length },
  ),
  toRows: changes =>
    R.zip(LINES, changes).flatMap(([[line, base], lineChanges]) =>
      BUDGET_YEARS.map((year, index) => ({
        Line: line,
        Year: year,
        Amount: Math.round((base * (1 + (lineChanges[index] ?? 0) / 100)) / 10) * 10,
      })),
    ),
  view: {
    viewName: 'Budget lines',
    viewType: 'bar-chart',
    propBindings: {
      xAxisProp: 'note.Line',
      yAxisProp: 'note.Amount',
      seriesProp: 'note.Year',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Budget line',
      yAxisLabel: 'Amount ($)',
      echartsOption: JSON.stringify(ZOOM_OPTION, null, 2),
    },
  },
})
