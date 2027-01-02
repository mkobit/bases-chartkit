import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = [
  '2025-01',
  '2025-02',
  '2025-03',
  '2025-04',
  '2025-05',
  '2025-06',
  '2025-07',
  '2025-08',
  '2025-09',
  '2025-10',
  '2025-11',
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
] as const

const BASE_ORDERS = [
  118, 142, 195, 240, 278, 224, 165, 190, 265, 312, 348, 286, 152, 174, 232, 268,
] as const

const GRADIENT_BARS_OPTION = toYamlOption({
  dataZoom: [{ type: 'inside' }],
  // The entry has no `type`, so it styles the bar series and keeps note clicks.
  series: {
    showBackground: true,
    backgroundStyle: { color: 'rgba(140, 155, 175, 0.16)' },
    itemStyle: {
      borderRadius: [4, 4, 0, 0],
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: '#6cb4ee' },
          { offset: 0.5, color: '#2b7cc7' },
          { offset: 1, color: '#1b4f8a' },
        ],
      },
    },
    emphasis: {
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#8cc9f5' },
            { offset: 0.7, color: '#2b7cc7' },
            { offset: 1, color: '#153e6c' },
          ],
        },
      },
    },
  },
})

export const gradientBars = defineGalleryRecipe<readonly number[]>({
  id: 'gradient-bars',
  sourceIds: ['bar-gradient'],
  categories: ['bar'],
  description:
    'Monthly orders drawn as bars with a vertical color gradient, a light background track, and inside zoom.',
  notePrefix: 'Orders',
  arbitrary: fc.array(fc.integer({ min: -25, max: 25 }), {
    minLength: MONTHS.length,
    maxLength: MONTHS.length,
  }),
  toRows: changes =>
    R.zip(MONTHS, changes).map(([month, change], index) => ({
      Month: month,
      Orders: (BASE_ORDERS[index] ?? 180) + change,
    })),
  view: {
    viewName: 'Gradient bars',
    viewType: 'bar-chart',
    propBindings: { xAxisProp: 'note.Month', yAxisProp: 'note.Orders' },
    literalOptions: {
      showLegend: false,
      yAxisLabel: 'Orders',
      echartsOption: GRADIENT_BARS_OPTION,
    },
  },
})
