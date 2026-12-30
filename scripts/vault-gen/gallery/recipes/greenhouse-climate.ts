import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MEASURES = [
  { name: 'Water', unit: 'L', type: 'bar', color: '#2f6db5', position: 'left', offset: 0 },
  { name: 'Harvest', unit: 'kg', type: 'bar', color: '#4d8b31', position: 'right', offset: 0 },
  {
    name: 'Temperature',
    unit: '°C',
    type: 'line',
    color: '#c05a1c',
    position: 'right',
    offset: 72,
  },
] as const

// `alignTicks` puts the ticks of the three axes on the same grid lines.
const GREENHOUSE_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { top: 8 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
  grid: { left: 72, right: 148, top: 76, bottom: 36 },
  xAxis: { type: 'category', axisTick: { alignWithLabel: true } },
  yAxis: MEASURES.map(measure => ({
    type: 'value',
    name: measure.name,
    position: measure.position,
    offset: measure.offset,
    alignTicks: true,
    axisLine: { show: true, lineStyle: { color: measure.color } },
    axisLabel: { formatter: `{value} ${measure.unit}` },
  })),
  series: MEASURES.map((measure, index) => ({
    type: measure.type,
    name: measure.name,
    datasetId: 'bases',
    yAxisIndex: index,
    itemStyle: { color: measure.color },
    ...(measure.type === 'line' ? { symbolSize: 8, lineStyle: { width: 3 } } : {}),
    encode: { x: 'note.Month', y: `note.${measure.name}`, tooltip: `note.${measure.name}` },
  })),
})

export const greenhouseClimate = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'greenhouse-climate',
  sourceIds: ['multiple-y-axis'],
  categories: ['bar'],
  description: 'Water, harvest, and temperature on three value axes with aligned ticks.',
  notePrefix: 'Greenhouse',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), {
      minLength: MEASURES.length,
      maxLength: MEASURES.length,
    }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: changes =>
    R.zip(MONTHS, changes).map(([month, [water = 0, harvest = 0, temperature = 0]], index) => {
      const summer = (1 - Math.cos((index / 12) * 2 * Math.PI)) / 2
      return {
        Month: month,
        Water: Math.round(40 + 190 * summer + 0.2 * water),
        Harvest: Math.max(1, Math.round(3 + 38 * summer ** 2 + 0.05 * harvest)),
        Temperature: Math.round((11 + 16 * summer + 0.015 * temperature) * 10) / 10,
      }
    }),
  view: {
    viewName: 'Greenhouse climate',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: GREENHOUSE_OPTION },
  },
})
