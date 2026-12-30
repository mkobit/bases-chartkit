import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const PLANTS = R.range(0, 90)

const HEIGHT_COLOR = '#2f8a52'
const WIDTH_COLOR = '#8a6d1f'

const HEIGHTS = { min: 20, max: 140 }
const WIDTHS = { min: 10, max: 60 }

const toHistogramDataset = (
  id: string,
  config: Readonly<{ value: string; binWidth: number; min: number; max: number }>,
) => ({
  id,
  fromDatasetId: 'bases',
  transform: { type: 'chartkit:histogram', config },
})

// Each side chart shows the distribution of the axis that it is next to. The
// bins have the same limits as the axes of the scatter chart.
const DISTRIBUTION_OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    toHistogramDataset('heights', { value: 'note.Height', binWidth: 10, ...HEIGHTS }),
    toHistogramDataset('widths', { value: 'note.Width', binWidth: 5, ...WIDTHS }),
  ],
  tooltip: { trigger: 'item' },
  grid: [
    { top: '32%', right: '30%', bottom: 56, left: 64 },
    { top: 16, right: '30%', bottom: '71%', left: 64 },
    { top: '32%', right: 24, bottom: 56, left: '73%' },
  ],
  xAxis: [
    {
      type: 'value',
      name: 'Height (cm)',
      nameLocation: 'middle',
      nameGap: 28,
      ...HEIGHTS,
    },
    { type: 'category', gridIndex: 1, axisLabel: { show: false }, axisTick: { show: false } },
    { type: 'value', gridIndex: 2, name: 'Plants', nameLocation: 'middle', nameGap: 28 },
  ],
  yAxis: [
    { type: 'value', name: 'Width (cm)', nameLocation: 'middle', nameGap: 40, ...WIDTHS },
    { type: 'value', gridIndex: 1, name: 'Plants', nameLocation: 'middle', nameGap: 40 },
    { type: 'category', gridIndex: 2, axisLabel: { show: false }, axisTick: { show: false } },
  ],
  series: [
    {
      type: 'scatter',
      name: 'Plants',
      datasetId: 'bases',
      symbolSize: 8,
      itemStyle: { opacity: 0.65 },
      encode: { x: 'note.Height', y: 'note.Width' },
    },
    {
      type: 'bar',
      name: 'Heights',
      datasetId: 'heights',
      xAxisIndex: 1,
      yAxisIndex: 1,
      barWidth: '98%',
      itemStyle: { color: HEIGHT_COLOR },
      encode: { x: 'Range', y: 'Count', tooltip: ['Range', 'Count'] },
    },
    {
      type: 'bar',
      name: 'Widths',
      datasetId: 'widths',
      xAxisIndex: 2,
      yAxisIndex: 2,
      barWidth: '98%',
      itemStyle: { color: WIDTH_COLOR },
      encode: { x: 'Count', y: 'Range', tooltip: ['Range', 'Count'] },
    },
  ],
})

export const plantSizeDistribution = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'plant-size-distribution',
  sourceIds: ['bar-histogram'],
  categories: ['scatter', 'bar'],
  description: 'Plant sizes with a histogram of the heights and a histogram of the widths.',
  notePrefix: 'Plant',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), { minLength: 5, maxLength: 5 }),
    { minLength: PLANTS.length, maxLength: PLANTS.length },
  ),
  toRows: changes =>
    changes.map(([a = 0, b = 0, c = 0, d = 0, e = 0]) => {
      // The sum of some changes gives more plants near the middle than at the ends.
      const height = 80 + (a + b + c) / 6
      return {
        Height: Math.round(height),
        Width: Math.round(35 + (height - 80) / 4 + (d + e) / 20),
      }
    }),
  view: {
    viewName: 'Plant size distribution',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: DISTRIBUTION_OPTION },
  },
})
