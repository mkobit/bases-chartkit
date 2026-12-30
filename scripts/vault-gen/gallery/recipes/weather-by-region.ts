import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)
const REGIONS = [
  { name: 'Coast', temperature: 15, rainfall: 82, wind: 26 },
  { name: 'Valley', temperature: 13, rainfall: 55, wind: 11 },
  { name: 'Mountain', temperature: 4, rainfall: 118, wind: 34 },
] as const
const METRICS = [
  { name: 'Temperature', label: 'Temperature (°C)', color: '#c05a1c' },
  { name: 'Rainfall', label: 'Rainfall (mm)', color: '#2f6db5' },
  { name: 'Wind', label: 'Wind (km/h)', color: '#0f8a7e' },
] as const

const CELLS = METRICS.flatMap(metric =>
  REGIONS.map(region => ({ metric, region, id: toDatasetId(`${metric.name} ${region.name}`) })),
)

// Each matrix cell holds one small grid with its own axes and one line.
const WEATHER_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Region',
    REGIONS.map(region => region.name),
  ),
  tooltip: { trigger: 'axis' },
  matrix: {
    top: 16,
    bottom: 56,
    left: 16,
    right: 16,
    x: { data: REGIONS.map(region => region.name), levelSize: 32 },
    y: { data: METRICS.map(metric => metric.label), levelSize: 112 },
  },
  grid: CELLS.map(({ id, metric, region }) => ({
    id,
    coordinateSystem: 'matrix',
    coord: [region.name, metric.label],
    top: 14,
    bottom: 12,
    left: 34,
    right: 12,
  })),
  xAxis: CELLS.map(({ id }) => ({
    id,
    gridId: id,
    type: 'category',
    axisLabel: { show: false },
    axisTick: { show: false },
    axisLine: { show: false },
  })),
  yAxis: CELLS.map(({ id }) => ({
    id,
    gridId: id,
    type: 'value',
    scale: true,
    splitNumber: 2,
    splitLine: { show: false },
    axisLabel: { fontSize: 10 },
  })),
  dataZoom: [
    { type: 'inside', xAxisIndex: 'all' },
    {
      type: 'slider',
      xAxisIndex: 'all',
      left: 128,
      right: 16,
      bottom: 12,
      height: 22,
      showDetail: false,
    },
  ],
  series: CELLS.map(({ id, metric, region }) => ({
    type: 'line',
    name: `${region.name}: ${metric.label}`,
    datasetId: toDatasetId(region.name),
    xAxisId: id,
    yAxisId: id,
    showSymbol: false,
    itemStyle: { color: metric.color },
    lineStyle: { width: 2 },
    encode: { x: 'note.Month', y: `note.${metric.name}`, tooltip: `note.${metric.name}` },
  })),
})

export const weatherByRegion = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'weather-by-region',
  sourceIds: ['matrix-sparkline'],
  categories: ['matrix', 'line'],
  description: 'Small lines in a matrix compare three weather values for three regions.',
  notePrefix: 'Weather',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), {
      minLength: MONTHS.length * METRICS.length,
      maxLength: MONTHS.length * METRICS.length,
    }),
    { minLength: REGIONS.length, maxLength: REGIONS.length },
  ),
  toRows: changes =>
    R.zip(REGIONS, changes).flatMap(([region, regionChanges]) =>
      MONTHS.map((month, index) => {
        const season = -Math.cos((index / 12) * 2 * Math.PI)
        const change = (offset: number): number =>
          (regionChanges[index * METRICS.length + offset] ?? 0) / 100
        return {
          Month: month,
          Region: region.name,
          Temperature: Math.round(region.temperature + 9 * season + 2 * change(0)),
          Rainfall: Math.round(region.rainfall * (1 - 0.3 * season + 0.3 * change(1))),
          Wind: Math.round(region.wind * (1 - 0.2 * season + 0.25 * change(2))),
        }
      }),
    ),
  view: {
    viewName: 'Weather by region',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: WEATHER_OPTION },
  },
})
