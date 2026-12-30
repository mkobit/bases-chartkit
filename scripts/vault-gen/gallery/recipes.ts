import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from './recipe'
import type { GalleryRecipe } from './recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)

const COST_CATEGORIES = [
  { name: 'Housing', base: 1200 },
  { name: 'Food', base: 480 },
  { name: 'Transport', base: 210 },
] as const

const MONTHLY_BUDGET = 1950

const monthlyCosts = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'monthly-costs',
  sourceIds: ['mix-line-bar'],
  categories: ['bar'],
  description:
    'Monthly costs as stacked bars, with the budget variance as a line on a second axis.',
  notePrefix: 'Cost',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -60, max: 90 }), {
      minLength: COST_CATEGORIES.length,
      maxLength: COST_CATEGORIES.length,
    }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: changes =>
    R.zip(MONTHS, changes).flatMap(([month, monthChanges], monthIndex) => {
      const seasonal = Math.round(70 * Math.cos((monthIndex / 12) * 2 * Math.PI))
      const costs = COST_CATEGORIES.map((category, index) => ({
        name: category.name,
        cost: category.base + (monthChanges[index] ?? 0) + (index === 1 ? seasonal : 0),
      }))
      const variance = R.sumBy(costs, row => row.cost) - MONTHLY_BUDGET
      return costs.map(row => ({
        Month: month,
        Category: row.name,
        Cost: row.cost,
        BudgetVariance: variance,
      }))
    }),
  view: {
    viewName: 'Monthly costs and budget variance',
    viewType: 'combo-chart',
    propBindings: {
      xAxisProp: 'note.Month',
      yAxisProp: 'note.Cost',
      seriesProp: 'note.Category',
      overlayProp: 'note.BudgetVariance',
    },
    literalOptions: {
      showLegend: true,
      primaryType: 'bar',
      primaryStack: true,
      overlayType: 'line',
      overlayDualAxis: true,
      yAxisLabel: 'Cost ($)',
      overlayYAxisLabel: 'Budget variance ($)',
    },
  },
})

const READING_START = Temporal.PlainDate.from('2025-03-01')
const READING_DAYS = 45

const touchZoomOption = {
  tooltip: { triggerOn: 'none' },
  grid: { bottom: 110 },
  xAxis: {
    type: 'time',
    axisPointer: {
      value: '2025-03-20',
      snap: true,
      // The default label adds 00:00:00 to a date. The tooltip shows the date.
      label: { show: false },
      handle: { show: true, margin: 40, size: 32 },
    },
  },
  dataZoom: [
    { type: 'inside', throttle: 50 },
    // The date labels beside the slider are cut off at the canvas edge.
    { type: 'slider', bottom: 10, height: 20, showDetail: false },
  ],
}

const dailyReading = defineGalleryRecipe<readonly number[]>({
  id: 'daily-reading',
  sourceIds: ['line-tooltip-touch'],
  categories: ['line', 'dataZoom'],
  description: 'Daily reading time with a touch handle for the tooltip and a zoomable time axis.',
  notePrefix: 'Reading',
  arbitrary: fc.array(fc.integer({ min: -12, max: 14 }), {
    minLength: READING_DAYS,
    maxLength: READING_DAYS,
  }),
  toRows: changes =>
    changes.map((change, index) => {
      const date = READING_START.add({ days: index })
      const weekend = date.dayOfWeek >= 6 ? 22 : 0
      return {
        Date: date,
        Minutes: Math.max(0, Math.round(34 + weekend + 9 * Math.sin(index / 6) + change)),
      }
    }),
  view: {
    viewName: 'Daily reading time',
    viewType: 'line-chart',
    propBindings: {
      xAxisProp: 'note.Date',
      yAxisProp: 'note.Minutes',
    },
    literalOptions: {
      echartsOption: JSON.stringify(touchZoomOption, null, 2),
    },
  },
})

const READING_FORMATS = [
  { name: 'Print', base: 9, phase: 0 },
  { name: 'Audiobook', base: 6, phase: 3 },
] as const

// `bases` holds the injected query rows. Each filter needs its own dataset,
// because Chart Kit rejects a transform on the `bases` entry.
const READING_BY_FORMAT_OPTION = `dataset:
  - id: bases
  - id: print
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Format, '=': Print }
  - id: audiobook
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Format, '=': Audiobook }
legend: {}
tooltip:
  trigger: axis
grid: { containLabel: true }
xAxis:
  type: category
  name: Month
  nameLocation: middle
  nameGap: 30
yAxis:
  type: value
  name: Hours
series:
  - type: line
    name: Print
    datasetId: print
    symbol: circle
    symbolSize: 8
    encode: { x: note.Month, y: note.Hours, tooltip: note.Hours }
  - type: line
    name: Audiobook
    datasetId: audiobook
    symbol: triangle
    symbolSize: 9
    lineStyle: { type: dashed }
    encode: { x: note.Month, y: note.Hours, tooltip: note.Hours }`

const readingByFormat = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'reading-by-format',
  sourceIds: ['data-transform-filter'],
  categories: ['line'],
  description: 'Two filtered series from one Bases query, written as a custom ECharts option.',
  notePrefix: 'Format',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -2, max: 2 }), {
      minLength: READING_FORMATS.length,
      maxLength: READING_FORMATS.length,
    }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: changes =>
    R.zip(MONTHS, changes).flatMap(([month, monthChanges], monthIndex) =>
      READING_FORMATS.map((format, index) => ({
        Month: month,
        Format: format.name,
        Hours: Math.max(
          1,
          format.base +
            Math.round(3 * Math.sin((monthIndex + format.phase) / 2)) +
            (monthChanges[index] ?? 0),
        ),
      })),
    ),
  view: {
    viewName: 'Reading by format',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: READING_BY_FORMAT_OPTION },
  },
})

export const galleryRecipes: readonly GalleryRecipe[] = [
  monthlyCosts,
  dailyReading,
  readingByFormat,
]
