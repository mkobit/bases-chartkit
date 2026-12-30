import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const YEARS = [
  { year: 2024, color: '#c05a1c', position: 'top' },
  { year: 2025, color: '#3d82cc', position: 'bottom' },
] as const
const RAINFALL_MM = [48, 41, 57, 72, 96, 118, 134, 121, 88, 69, 60, 52] as const

// Each year has its own category axis. The axis color tells the reader which
// line belongs to it.
const RAINFALL_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Year',
    YEARS.map(({ year }) => year),
  ),
  legend: { top: 4 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
  grid: { left: 64, right: 28, top: 84, bottom: 48 },
  xAxis: YEARS.map(({ color, position }) => ({
    type: 'category',
    position,
    axisTick: { alignWithLabel: true },
    axisLine: { onZero: false, lineStyle: { color } },
    axisLabel: { color, hideOverlap: true },
  })),
  yAxis: { type: 'value', name: 'Rainfall (mm)', nameLocation: 'middle', nameGap: 42 },
  series: YEARS.map(({ year, color }, index) => ({
    type: 'line',
    name: String(year),
    datasetId: toDatasetId(year),
    xAxisIndex: index,
    smooth: true,
    symbol: index === 0 ? 'triangle' : 'circle',
    symbolSize: 8,
    itemStyle: { color },
    lineStyle: { width: 3 },
    emphasis: { focus: 'series' },
    encode: { x: 'note.Month', y: 'note.Rainfall', tooltip: 'note.Rainfall' },
  })),
})

export const rainfallByYear = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'rainfall-by-year',
  sourceIds: ['multiple-x-axis'],
  categories: ['line'],
  description: 'Monthly rainfall for two years. Each year has its own month axis.',
  notePrefix: 'Rain',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -26, max: 30 }), {
      minLength: RAINFALL_MM.length,
      maxLength: RAINFALL_MM.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([{ year }, yearChanges]) =>
      RAINFALL_MM.map((base, index) => ({
        Year: year,
        Month: `${year}-${String(index + 1).padStart(2, '0')}`,
        Rainfall: base + (yearChanges[index] ?? 0),
      })),
    ),
  view: {
    viewName: 'Rainfall by year',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: RAINFALL_OPTION },
  },
})
