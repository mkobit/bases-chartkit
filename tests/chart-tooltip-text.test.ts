import { expect, test } from 'bun:test'
import type { EChartsOption } from 'echarts'
import { createCalendarChartOption } from '../src/charts/transformers/calendar'
import { createCandlestickChartOption } from '../src/charts/transformers/candlestick'
import { createCartesianChartOption } from '../src/charts/transformers/cartesian'
import { createChordChartOption } from '../src/charts/transformers/chord'
import { createComboChartOption } from '../src/charts/transformers/combo'
import { createFunnelChartOption } from '../src/charts/transformers/funnel'
import { createGanttChartOption } from '../src/charts/transformers/gantt'
import { createGaugeChartOption } from '../src/charts/transformers/gauge'
import { createGraphChartOption } from '../src/charts/transformers/graph'
import { createHeatmapChartOption } from '../src/charts/transformers/heatmap'
import { createMapChartOption } from '../src/charts/transformers/map'
import { createPictorialBarChartOption } from '../src/charts/transformers/pictorial-bar'
import { createPieChartOption } from '../src/charts/transformers/pie'
import { buildScatterPointParts } from '../src/charts/transformers/scatter-points'
import { createWaterfallChartOption } from '../src/charts/transformers/waterfall'

const label = `<draft> & 'review' "today"`
const encoded = '&lt;draft&gt; &amp; &#39;review&#39; &quot;today&quot;'
const date = '2026-01-01'
const candle = { x: label, open: 2, high: 4, low: 1, close: 3 }
const row = { x: label, y: 3, s: label }
const itemParams = { name: label, seriesName: label, value: 3 }
const data = [{ ...candle, ...row, date, end: '2026-01-03', target: 'Review', value: 3 }]
const valueFormat = `{value} ${label}`
const formatted = `3 ${encoded}`

interface FormatterCase {
  readonly chart: string
  readonly option: Pick<EChartsOption, 'tooltip'>
  readonly params: unknown
  readonly text: string
}

const cases: readonly FormatterCase[] = [
  {
    chart: 'Calendar',
    option: createCalendarChartOption(data, 'date', { valueProp: 'value', valueFormat }),
    params: { value: [date, 3] },
    text: `${date} : ${formatted}`,
  },
  {
    chart: 'Candlestick',
    option: createCandlestickChartOption(data, 'x', { valueFormat }),
    params: { value: candle },
    text: `<b>${encoded}</b><br/>Open: 2 ${encoded}`,
  },
  {
    chart: 'Cartesian',
    option: createCartesianChartOption(data, 'x', 'y', 'bar', { xAxisLabel: label, valueFormat }),
    params: { value: row },
    text: `<b>${encoded}: ${encoded}</b><br/>${encoded}: ${formatted}`,
  },
  {
    chart: 'Chord',
    option: createChordChartOption(data, 'x', 'target', { valueProp: 'value', valueFormat }),
    params: itemParams,
    text: `${encoded} : ${formatted}`,
  },
  {
    chart: 'Combo',
    option: createComboChartOption(data, 'x', 'y', { xAxisLabel: label, valueFormat }),
    params: { ...itemParams, axisValueLabel: label },
    text: `<b>${encoded}: ${encoded}</b><br/>${encoded}: ${formatted}`,
  },
  {
    chart: 'Funnel',
    option: createFunnelChartOption(data, 'x', 'value', { valueFormat }),
    params: itemParams,
    text: `${encoded} : ${formatted}`,
  },
  {
    chart: 'Gantt',
    option: createGanttChartOption(data, {
      taskProp: 'x',
      startProp: 'date',
      endProp: 'end',
      valueFormat,
    }),
    params: { ...itemParams, data: { start: 0, end: 3, value: 3 } },
    text: `<div><b>${encoded}</b></div><div> <b>${encoded}</b> <br/>Start: 1970-01-01<br/>End: 1970-01-01<br/>Duration: ${formatted}`,
  },
  {
    chart: 'Gauge',
    option: createGaugeChartOption(data, 'value', { valueFormat }),
    params: itemParams,
    text: `${encoded} <br/>${encoded} : ${formatted}`,
  },
  {
    chart: 'Graph',
    option: createGraphChartOption(data, 'x', 'target', { valueProp: 'value', valueFormat }),
    params: itemParams,
    text: `${encoded} : ${formatted}`,
  },
  {
    chart: 'Heatmap',
    option: createHeatmapChartOption(data, 'x', 'target', {
      xAxisLabel: label,
      valueLabel: label,
      valueFormat,
    }),
    params: { value: { x: label, y: label, value: 3 } },
    text: `${encoded}: ${encoded}<br/>target: ${encoded}<br/>${encoded}: ${formatted}`,
  },
  {
    chart: 'Map',
    option: createMapChartOption(data, 'Regions', {
      mapName: 'Regions',
      regionProp: 'x',
      valueProp: 'value',
      valueFormat,
    }),
    params: itemParams,
    text: `${encoded} : ${formatted}`,
  },
  {
    chart: 'Pictorial bar',
    option: createPictorialBarChartOption(data, 'x', 'y', { valueFormat }),
    params: { ...itemParams, value: row },
    text: `<b>${encoded}</b><br/>${encoded}: ${formatted}`,
  },
  {
    chart: 'Pie',
    option: createPieChartOption(data, 'x', 'value', { valueFormat }),
    params: { ...itemParams, value: { name: label, value: 3 } },
    text: `${encoded}: ${formatted}`,
  },
  {
    chart: 'Scatter',
    option: buildScatterPointParts(data, 'x', 'y', {
      xAxisLabel: label,
      yAxisLabel: label,
      valueFormat,
    }),
    params: { ...itemParams, value: row },
    text: `<b>${encoded}</b><br/>${encoded}: ${encoded}<br/>${encoded}: ${formatted}`,
  },
  {
    chart: 'Waterfall',
    option: createWaterfallChartOption(data, 'x', 'y', { valueFormat }),
    params: [{ ...itemParams, seriesName: 'Increase' }],
    text: `${formatted}</span>`,
  },
]

for (const example of cases) {
  test(`${example.chart} tooltip preserves punctuation as text`, () => {
    const tooltip = example.option.tooltip
    const formatter = tooltip && 'formatter' in tooltip ? tooltip.formatter : undefined
    if (typeof formatter !== 'function') {
      throw new Error('Expected a custom tooltip formatter')
    }
    const html: unknown = Reflect.apply(formatter, undefined, [example.params])
    expect(typeof html).toBe('string')
    expect(String(html)).toContain(example.text)
    expect(String(html)).not.toContain('<draft>')
  })
}
