import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const YEARS = R.range(2022, 2026)
const SPENDING_CATEGORIES = [
  { name: 'Groceries', base: 420 },
  { name: 'Home', base: 310 },
  { name: 'Travel', base: 190 },
  { name: 'Learning', base: 125 },
  { name: 'Leisure', base: 165 },
] as const

const SPENDING_BY_YEAR_OPTION = `dataset:
  - id: bases
  - id: spending-2022
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Year, '=': 2022 }
  - id: spending-2023
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Year, '=': 2023 }
  - id: spending-2024
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Year, '=': 2024 }
  - id: spending-2025
    fromDatasetId: bases
    transform:
      type: filter
      config: { dimension: note.Year, '=': 2025 }
tooltip: { trigger: item }
series:
  - type: pie
    name: '2022'
    datasetId: spending-2022
    radius: 19%
    labelLine: { length: 8, length2: 6 }
    center: ['25%', '28%']
    encode: { itemName: note.Category, value: note.Amount }
  - type: pie
    name: '2023'
    datasetId: spending-2023
    radius: 19%
    labelLine: { length: 8, length2: 6 }
    center: ['75%', '28%']
    encode: { itemName: note.Category, value: note.Amount }
  - type: pie
    name: '2024'
    datasetId: spending-2024
    radius: 19%
    labelLine: { length: 8, length2: 6 }
    center: ['25%', '76%']
    encode: { itemName: note.Category, value: note.Amount }
  - type: pie
    name: '2025'
    datasetId: spending-2025
    radius: 19%
    labelLine: { length: 8, length2: 6 }
    center: ['75%', '76%']
    encode: { itemName: note.Category, value: note.Amount }
graphic:
  - type: text
    left: '21%'
    top: '2%'
    style: { text: '2022', fill: '#ffffff', backgroundColor: '#35445b', padding: [3, 8], borderRadius: 3, textAlign: center, fontSize: 14, fontWeight: bold }
  - type: text
    left: '71%'
    top: '2%'
    style: { text: '2023', fill: '#ffffff', backgroundColor: '#35445b', padding: [3, 8], borderRadius: 3, textAlign: center, fontSize: 14, fontWeight: bold }
  - type: text
    left: '21%'
    top: '51%'
    style: { text: '2024', fill: '#ffffff', backgroundColor: '#35445b', padding: [3, 8], borderRadius: 3, textAlign: center, fontSize: 14, fontWeight: bold }
  - type: text
    left: '71%'
    top: '51%'
    style: { text: '2025', fill: '#ffffff', backgroundColor: '#35445b', padding: [3, 8], borderRadius: 3, textAlign: center, fontSize: 14, fontWeight: bold }`

export const spendingByYear = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'spending-by-year',
  sourceIds: ['data-transform-multiple-pie'],
  categories: ['dataset', 'pie'],
  description: 'Four small pie charts compare household spending categories by year.',
  notePrefix: 'Spend',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -45, max: 55 }), {
      minLength: SPENDING_CATEGORIES.length,
      maxLength: SPENDING_CATEGORIES.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([year, yearChanges], yearIndex) =>
      SPENDING_CATEGORIES.map((category, categoryIndex) => ({
        Year: year,
        Category: category.name,
        Amount: Math.round(
          Math.max(
            40,
            category.base +
              32 * Math.sin((yearIndex + categoryIndex) / 1.8) +
              (yearChanges[categoryIndex] ?? 0),
          ),
        ),
      })),
    ),
  view: {
    viewName: 'Spending by year',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: SPENDING_BY_YEAR_OPTION },
  },
})
