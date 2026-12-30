import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const AREAS = [
  { name: 'Tests', base: 86, color: '#2f6db5', offset: '-60%' },
  { name: 'Docs', base: 48, color: '#c0752a', offset: '0%' },
  { name: 'Reviews', base: 67, color: '#2a7f76', offset: '60%' },
] as const

// Three gauges with the same scale look like one dial with three pointers. A
// gauge ignores `encode` and reads its value from the first dimension.
const CONFIDENCE_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Area',
    AREAS.map(area => area.name),
  ),
  tooltip: { trigger: 'item' },
  series: AREAS.map((area, index) => ({
    type: 'gauge',
    name: area.name,
    datasetId: toDatasetId(area.name),
    center: ['50%', '46%'],
    radius: '80%',
    itemStyle: { color: area.color },
    anchor: {
      show: true,
      showAbove: true,
      size: 16,
      itemStyle: { color: '#808080', borderWidth: 0 },
    },
    pointer: { length: `${74 - 10 * index}%`, width: 7 },
    axisLine: { show: index === 0, roundCap: true, lineStyle: { width: 10 } },
    axisTick: { show: index === 0 },
    splitLine: { show: index === 0 },
    axisLabel: { show: index === 0 },
    title: { show: false },
    detail: {
      offsetCenter: [area.offset, '108%'],
      fontSize: 14,
      color: '#ffffff',
      backgroundColor: area.color,
      borderRadius: 3,
      padding: [4, 8],
      formatter: `${area.name} {value}%`,
    },
    dimensions: ['note.Confidence', 'note.Area'],
  })),
})

export const releaseConfidence = defineGalleryRecipe<readonly number[]>({
  id: 'release-confidence',
  sourceIds: ['gauge-multi-title'],
  categories: ['gauge'],
  description: 'Three pointers on one dial, with a colored value label for each.',
  notePrefix: 'Confidence',
  arbitrary: fc.array(fc.integer({ min: -7, max: 8 }), {
    minLength: AREAS.length,
    maxLength: AREAS.length,
  }),
  toRows: changes =>
    R.zip(AREAS, changes).map(([area, change]) => ({
      Area: area.name,
      Confidence: area.base + change,
    })),
  view: {
    viewName: 'Release confidence',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: CONFIDENCE_OPTION },
  },
})
