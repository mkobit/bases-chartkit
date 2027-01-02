import { describe, expect, it } from 'bun:test'
import type { EChartsOption } from 'echarts'
import { transformDataToChartOption } from '../../src/charts/transformer'
import type { ChartType } from '../../src/charts/transformers/base'

const ROWS = [
  { month: 'January', amount: 10, region: 'North', open: 1, close: 2, low: 0, high: 3 },
  { month: 'February', amount: 20, region: 'South', open: 2, close: 3, low: 1, high: 4 },
]
const LARGE = { containerWidth: 700, containerHeight: 400 }
const LOW = { containerWidth: 500, containerHeight: 319 }
const NARROW = { containerWidth: 399, containerHeight: 400 }
const PANEL = { containerWidth: 290, containerHeight: 275 }

function chart(
  type: ChartType,
  options: Parameters<typeof transformDataToChartOption>[4],
): EChartsOption {
  return transformDataToChartOption(ROWS, 'month', 'amount', type, options)
}

const zoomTypes = ({ dataZoom }: EChartsOption) => [dataZoom ?? []].flat().map(({ type }) => type)

describe('compact chart layout', () => {
  it.each(['bar', 'line', 'combo'] as const)(
    'replaces the zoom slider of a low %s chart with the inside zoom',
    type => {
      expect(zoomTypes(chart(type, { ...LOW, containerHeight: 320 }))).toEqual(['slider', 'inside'])
      expect(zoomTypes(chart(type, LOW))).toEqual(['inside'])
    },
  )

  it('replaces the zoom slider of a low candlestick chart with the inside zoom', () => {
    expect(zoomTypes(chart('candlestick', LARGE))).toEqual(['inside', 'slider'])
    expect(zoomTypes(chart('candlestick', LOW))).toEqual(['inside'])
  })

  it('shows the title but not the description in a low chart', () => {
    const text = { title: 'Spend', description: 'For each month' }
    expect(chart('gauge', { ...LARGE, ...text }).title).toMatchObject({
      text: 'Spend',
      subtext: 'For each month',
    })
    const low = chart('gauge', { ...LOW, ...text })
    expect(low.title).toMatchObject({ text: 'Spend' })
    expect(low.title).not.toHaveProperty('subtext')
  })

  it.each([
    ['low', LOW],
    ['narrow', NARROW],
  ])('hides the legend of one series in a %s chart', (_, size) => {
    expect(chart('bar', { ...LARGE, legend: true }).legend).toBeDefined()
    expect(chart('bar', { ...size, legend: true }).legend).toBeUndefined()
  })

  it('keeps a legend that identifies series or slices', () => {
    expect(chart('bar', { ...PANEL, legend: true, seriesProp: 'region' }).legend).toBeDefined()
    expect(chart('pie', { ...PANEL, legend: true }).legend).toBeDefined()
  })

  it.each(['bar', 'line', 'scatter'] as const)(
    'puts the x axis name of a narrow %s chart below the axis',
    type => {
      expect(chart(type, { ...NARROW, containerWidth: 400 }).xAxis).not.toHaveProperty(
        'nameLocation',
      )
      expect(chart(type, NARROW).xAxis).toMatchObject({ name: 'month', nameLocation: 'middle' })
    },
  )

  it('hides the cell values of a small heatmap only when the cells are narrow', () => {
    const heatmap = (columns: number) =>
      transformDataToChartOption(
        Array.from({ length: columns }, (_, hour) => ({ hour: `${hour}`, day: 'Monday', load: 5 })),
        'hour',
        'day',
        'heatmap',
        { ...PANEL, valueProp: 'load' },
      ).series
    expect(heatmap(4)).toMatchObject([{ label: { show: true } }])
    expect(heatmap(24)).toMatchObject([{ label: { show: false } }])
  })

  it('does not change a chart with an unknown size', () => {
    const options = { legend: true, title: 'Spend', description: 'For each month' }
    expect(chart('bar', { ...options, containerHeight: 0 }).title).toHaveProperty('subtext')
    expect(chart('bar', options).legend).toBeDefined()
  })

  it.each([
    ['pie', 'panel', PANEL],
    ['pie', 'narrow', NARROW],
    ['pie', 'low', LOW],
    ['rose', 'panel', PANEL],
    ['rose', 'narrow', NARROW],
    ['rose', 'low', LOW],
  ] as const)('hides labels on a %s chart at %s size when a legend is shown', (type, _, size) => {
    const result = chart(type, { ...size, legend: true })
    expect(result.series).toMatchObject([{ label: { show: false }, labelLine: { show: false } }])
  })

  it.each(['pie', 'rose'] as const)(
    'keeps labels on a small %s chart without a legend and on a large chart with a legend',
    type => {
      const smallNoLegend = chart(type, { ...PANEL, legend: false })
      const largeWithLegend = chart(type, { ...LARGE, legend: true })
      expect(smallNoLegend.series).not.toMatchObject([{ label: { show: false } }])
      expect(largeWithLegend.series).not.toMatchObject([{ label: { show: false } }])
    },
  )

  it('hides labels on a small funnel chart only when a legend is shown', () => {
    expect(chart('funnel', { ...PANEL, legend: true }).series).toMatchObject([
      { label: { show: false } },
    ])
    expect(chart('funnel', { ...PANEL, legend: false }).series).toMatchObject([
      { label: { show: true, position: 'inside' } },
    ])
    expect(chart('funnel', { ...LARGE, legend: true }).series).toMatchObject([
      { label: { show: true, position: 'inside' } },
    ])
  })

  it('keeps labels on a small sunburst chart because it has no legend', () => {
    const result = chart('sunburst', { ...PANEL, legend: true })
    expect(result.legend).toBeUndefined()
    expect(result.series).toMatchObject([{ label: { rotate: 'radial', overflow: 'truncate' } }])
  })
})
