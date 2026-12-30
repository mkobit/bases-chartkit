import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)

const COST_CATEGORIES = [
  { name: 'Housing', base: 1200 },
  { name: 'Food', base: 480 },
  { name: 'Transport', base: 210 },
] as const

const MONTHLY_BUDGET = 1950

export const monthlyCosts = defineGalleryRecipe<readonly (readonly number[])[]>({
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
