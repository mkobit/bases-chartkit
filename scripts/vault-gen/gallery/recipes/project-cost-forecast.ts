import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-02-03')
const WEEKS = R.range(0, 26)

// The band is two stacked lines. The first line is the low estimate and has no
// fill. The second line adds the span, so its fill covers low to high.
const COST_FORECAST_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { top: 8, icon: 'roundRect', data: ['Estimate', 'Low to high'] },
  tooltip: { trigger: 'axis' },
  grid: { left: 72, right: 28, top: 56, bottom: 56 },
  xAxis: {
    type: 'time',
    name: 'Week starting',
    nameLocation: 'middle',
    nameGap: 32,
    axisLabel: { hideOverlap: true },
  },
  yAxis: { type: 'value', name: 'Cost (thousand $)' },
  series: [
    {
      type: 'line',
      name: 'Low',
      datasetId: 'bases',
      stack: 'range',
      symbol: 'none',
      silent: true,
      lineStyle: { opacity: 0 },
      tooltip: { show: false },
      encode: { x: 'note.Week', y: 'note.Low' },
    },
    {
      type: 'line',
      name: 'Low to high',
      datasetId: 'bases',
      stack: 'range',
      symbol: 'none',
      lineStyle: { opacity: 0 },
      itemStyle: { color: '#6d9fd0' },
      areaStyle: { color: '#6d9fd0', opacity: 0.35 },
      encode: { x: 'note.Week', y: 'formula.Span', tooltip: ['note.Low', 'note.High'] },
    },
    {
      type: 'line',
      name: 'Estimate',
      datasetId: 'bases',
      showSymbol: false,
      lineStyle: { width: 3 },
      itemStyle: { color: '#2f6db5' },
      encode: { x: 'note.Week', y: 'note.Estimate', tooltip: 'note.Estimate' },
    },
  ],
})

export const projectCostForecast = defineGalleryRecipe<readonly number[]>({
  id: 'project-cost-forecast',
  sourceIds: ['confidence-band'],
  categories: ['line'],
  description: 'A cost estimate for each week, with a band from the low to the high estimate.',
  notePrefix: 'Forecast',
  arbitrary: fc.array(fc.integer({ min: -3, max: 4 }), {
    minLength: WEEKS.length,
    maxLength: WEEKS.length,
  }),
  toRows: changes =>
    R.zip(WEEKS, changes).map(([week, change]) => {
      const estimate = Math.round(42 + 3.1 * week + 7 * Math.sin(week / 3) + change)
      const margin = 3 + Math.round(week * 0.9)
      return {
        Week: START_DAY.add({ weeks: week }),
        Low: estimate - margin,
        Estimate: estimate,
        High: estimate + Math.round(margin * 1.4),
      }
    }),
  view: {
    viewName: 'Project cost forecast',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Span: 'High - Low' },
    literalOptions: { echartsOption: COST_FORECAST_OPTION },
  },
})
