import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const YEARS = R.range(2020, 2026)
const REGIONS = [
  { name: 'North', solar: 14, wind: 62 },
  { name: 'Coast', solar: 26, wind: 71 },
  { name: 'Valley', solar: 38, wind: 18 },
  { name: 'Highlands', solar: 17, wind: 49 },
  { name: 'Center', solar: 31, wind: 24 },
  { name: 'South', solar: 52, wind: 15 },
] as const
const SOURCES = [
  { name: 'Solar', color: '#c98a12' },
  { name: 'Wind', color: '#2f6db5' },
] as const

// Each timeline step gives the same two series a different filtered dataset.
const TIMELINE_OPTION = toYamlOption({
  timeline: {
    axisType: 'category',
    data: YEARS.map(String),
    currentIndex: YEARS.length - 1,
    playInterval: 1500,
    left: 48,
    right: 48,
    bottom: 8,
  },
  dataset: filterDatasets('note.Year', YEARS),
  legend: { top: 8 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { left: 72, right: 24, top: 60, bottom: 96 },
  xAxis: { type: 'category' },
  yAxis: { type: 'value', name: 'Energy (GWh)', max: 200 },
  series: SOURCES.map(source => ({
    type: 'bar',
    name: source.name,
    itemStyle: { color: source.color },
    encode: { x: 'note.Region', y: `note.${source.name}`, tooltip: `note.${source.name}` },
  })),
  options: YEARS.map(year => ({
    series: SOURCES.map(() => ({ datasetId: toDatasetId(year) })),
  })),
})

export const energyByRegionTimeline = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'energy-by-region-timeline',
  sourceIds: ['mix-timeline-finance'],
  categories: ['bar'],
  description: 'Solar and wind energy for each region, with a timeline that changes the year.',
  notePrefix: 'Energy',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -12, max: 14 }), {
      minLength: REGIONS.length * SOURCES.length,
      maxLength: REGIONS.length * SOURCES.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([year, yearChanges], yearIndex) =>
      REGIONS.map((region, index) => ({
        Year: year,
        Region: region.name,
        Solar: Math.round(region.solar * 1.24 ** yearIndex + (yearChanges[2 * index] ?? 0) / 3),
        Wind: Math.round(region.wind * 1.13 ** yearIndex + (yearChanges[2 * index + 1] ?? 0)),
      })),
    ),
  view: {
    viewName: 'Energy by region timeline',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TIMELINE_OPTION },
  },
})
