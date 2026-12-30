import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)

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

export const readingByFormat = defineGalleryRecipe<readonly (readonly number[])[]>({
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
