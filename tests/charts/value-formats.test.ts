import { describe, expect, it } from 'bun:test'
import type { EChartsOption } from 'echarts'
import { transformDataToChartOption } from '../../src/charts/transformer'
import type { ChartType } from '../../src/charts/transformers/base'
import { isRecord } from '../../src/charts/transformers/bases-values'

const ROWS = [
  { name: '2024-01-15', amount: 1500, size: 2 },
  { name: '2024-02-15', amount: 2500, size: 4 },
]

/** Shows a value as the axis does. Without a formatter, ECharts selects the text. */
function axisText(axis: unknown, value: unknown, index = 0): unknown {
  const item: unknown = Array.isArray(axis) ? axis[index] : axis
  const label = isRecord(item) && isRecord(item['axisLabel']) ? item['axisLabel'] : {}
  const { formatter } = label
  return typeof formatter === 'function' ? formatter(value) : formatter
}

function tooltipValueText(option: EChartsOption, value: unknown): unknown {
  const { tooltip } = option
  const format = isRecord(tooltip) ? tooltip['valueFormatter'] : undefined
  return typeof format === 'function' ? format(value) : undefined
}

function chart(type: ChartType, options: Parameters<typeof transformDataToChartOption>[4]) {
  return transformDataToChartOption(ROWS, 'name', 'amount', type, options)
}

describe('value formats', () => {
  const flippable: readonly ChartType[] = ['bar', 'line', 'pictorialBar', 'waterfall', 'bullet']

  it.each(flippable)('keeps each format with its data when a %s chart is flipped', type => {
    const formats = { xAxisFormat: 'YYYY-MM', yAxisFormat: 'compact' }
    const upright = chart(type, formats)
    expect(axisText(upright.xAxis, '2024-01-15')).toBe('2024-01')
    expect(axisText(upright.yAxis, 1500)).toBe('1.5K')

    const flipped = chart(type, { ...formats, flipAxis: true })
    expect(axisText(flipped.yAxis, '2024-01-15')).toBe('2024-01')
    expect(axisText(flipped.xAxis, 1500)).toBe('1.5K')
  })

  it('applies only the x format to categories when a flipped chart has no y format', () => {
    const flipped = chart('bar', { xAxisFormat: 'YYYY-MM', flipAxis: true })
    expect(axisText(flipped.xAxis, 1500)).toBeUndefined()
  })

  it('uses the value format for a value axis and not for a category axis', () => {
    const options = { valueFormat: '{value} pts' }
    expect(axisText(chart('scatter', options).yAxis, 5)).toBe('5 pts')
    expect(
      axisText(chart('heatmap', { ...options, valueProp: 'size' }).yAxis, 'Mon'),
    ).toBeUndefined()
  })

  it('keeps the percent axis of a Pareto chart', () => {
    const { yAxis } = chart('pareto', { yAxisFormat: 'currency:USD' })
    expect(axisText(yAxis, 1500)).toBe('$1,500.00')
    expect(axisText(yAxis, 80, 1)).toBe('{value} %')
  })

  it('formats one value or a list of values in a standard tooltip', () => {
    const option = chart('boxplot', { valueFormat: 'compact' })
    expect(tooltipValueText(option, 1500)).toBe('1.5K')
    expect(tooltipValueText(option, [1500, 2500])).toBe('1.5K, 2.5K')
    expect(tooltipValueText(chart('boxplot', {}), 1500)).toBeUndefined()
  })

  it('formats the limits of a histogram bin one time', () => {
    const { xAxis } = chart('histogram', { binCount: 2, xAxisFormat: '{value} ms' })
    const axis: unknown = Array.isArray(xAxis) ? xAxis[0] : xAxis
    expect(isRecord(axis) && axis['data']).toEqual(['1,500 ms - 2,000 ms', '2,000 ms - 2,500 ms'])
    expect(axisText(xAxis, '1500 ms - 2000 ms')).toBeUndefined()
  })
})
