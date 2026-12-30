import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const DISTRICTS = [
  { name: 'Harbor', base: 1850 },
  { name: 'Old Town', base: 1720 },
  { name: 'Riverside', base: 1610 },
  { name: 'Market', base: 1480 },
  { name: 'University', base: 1390 },
  { name: 'Station', base: 1310 },
  { name: 'Parkside', base: 1260 },
  { name: 'Mill Hill', base: 1150 },
  { name: 'Eastgate', base: 1080 },
  { name: 'Westfield', base: 1010 },
  { name: 'Orchard', base: 940 },
  { name: 'Quarry', base: 860 },
] as const

// A transparent bar lifts each range bar from zero to the lowest rent.
const RENT_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { bottom: 4, data: ['Range', 'Average'] },
  tooltip: { trigger: 'item' },
  polar: { center: ['50%', '47%'], radius: '72%' },
  angleAxis: { type: 'category' },
  radiusAxis: {
    type: 'value',
    axisLabel: { formatter: '${value}', showMaxLabel: false },
    splitNumber: 4,
  },
  series: [
    {
      type: 'bar',
      name: 'Lowest',
      datasetId: 'bases',
      coordinateSystem: 'polar',
      stack: 'rent',
      silent: true,
      itemStyle: { color: 'transparent' },
      encode: { angle: 'note.District', radius: 'note.Lowest' },
    },
    {
      type: 'bar',
      name: 'Range',
      datasetId: 'bases',
      coordinateSystem: 'polar',
      stack: 'rent',
      itemStyle: { color: '#7fa8d6' },
      encode: {
        angle: 'note.District',
        radius: 'formula.Span',
        tooltip: ['note.Lowest', 'note.Highest'],
      },
    },
    {
      type: 'scatter',
      name: 'Average',
      datasetId: 'bases',
      coordinateSystem: 'polar',
      symbol: 'circle',
      symbolSize: 11,
      itemStyle: { color: '#c05a1c' },
      encode: { angle: 'note.District', radius: 'note.Average', tooltip: 'note.Average' },
    },
  ],
})

export const rentRangeByDistrict = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'rent-range-by-district',
  sourceIds: ['bar-polar-real-estate'],
  categories: ['bar'],
  description: 'The lowest, average, and highest rent of each district on a polar axis.',
  notePrefix: 'Rent',
  arbitrary: fc.array(
    fc.tuple(
      fc.integer({ min: 14, max: 30 }),
      fc.integer({ min: 22, max: 60 }),
      fc.integer({ min: -4, max: 4 }),
    ),
    { minLength: DISTRICTS.length, maxLength: DISTRICTS.length },
  ),
  toRows: spreads =>
    R.zip(DISTRICTS, spreads).map(([district, [below = 0, above = 0, change = 0]]) => {
      const average = Math.round((district.base * (1 + change / 100)) / 10) * 10
      return {
        District: district.name,
        Lowest: Math.round((average * (1 - below / 100)) / 10) * 10,
        Average: average,
        Highest: Math.round((average * (1 + above / 100)) / 10) * 10,
      }
    }),
  view: {
    viewName: 'Rent range by district',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Span: 'Highest - Lowest' },
    literalOptions: { echartsOption: RENT_OPTION },
  },
})
