import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const YEARS = [
  { year: 2024, align: 'right', left: '18%', titleLeft: '33.5%' },
  { year: 2025, align: 'left', left: '51%', titleLeft: '66.5%' },
] as const
const STAGES = [
  { name: 'Applications', share: 1 },
  { name: 'Phone calls', share: 0.62 },
  { name: 'Interviews', share: 0.36 },
  { name: 'Offers', share: 0.15 },
  { name: 'Hires', share: 0.09 },
] as const

// The two funnels touch at the center, so the reader can compare each stage.
const FUNNEL_COMPARE_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Year',
    YEARS.map(({ year }) => year),
  ),
  title: YEARS.map(({ year, titleLeft }) => ({
    text: String(year),
    left: titleLeft,
    top: 12,
    textAlign: 'center',
    textStyle: { fontSize: 15 },
  })),
  tooltip: { trigger: 'item' },
  series: YEARS.map(({ year, align, left }) => ({
    type: 'funnel',
    name: String(year),
    datasetId: toDatasetId(year),
    funnelAlign: align,
    left,
    top: 52,
    bottom: 20,
    width: '31%',
    min: 0,
    minSize: '2%',
    gap: 3,
    label: { position: align === 'right' ? 'left' : 'right', formatter: '{b}: {@note.People}' },
    labelLine: { show: true },
    encode: { itemName: 'note.Stage', value: 'note.People' },
  })),
})

export const applicationsByYear = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'applications-by-year',
  sourceIds: ['funnel-align'],
  categories: ['funnel'],
  description: 'Two mirrored funnels compare the stages of two hiring years.',
  notePrefix: 'Stage',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -6, max: 8 }), {
      minLength: STAGES.length,
      maxLength: STAGES.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([{ year }, yearChanges], yearIndex) =>
      STAGES.map((stage, index) => ({
        Year: year,
        Stage: stage.name,
        People: Math.round(
          (180 + 70 * yearIndex) * stage.share * (1 + (yearChanges[index] ?? 0) / 100),
        ),
      })),
    ),
  view: {
    viewName: 'Applications by year',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: FUNNEL_COMPARE_OPTION },
  },
})
