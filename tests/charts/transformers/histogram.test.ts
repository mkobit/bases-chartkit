import { describe, it, expect } from 'bun:test'
import { createHistogramChartOption } from '../../../src/charts/transformers/histogram'
import type { BarSeriesOption, EChartsOption } from 'echarts'

// EChartsOption['series'] is a `type`-discriminated union, so checking the
// literal `type` narrows the first series to BarSeriesOption with no cast. The
// `| undefined` is preserved (via `?.`) so the existing per-assertion
// strictNullChecks `@ts-expect-error`s stay accurate.
function firstBarSeries(option: EChartsOption): BarSeriesOption | undefined {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  if (series !== undefined && series.type !== 'bar') {
    throw new Error(`expected a bar series, got ${String(series.type)}`)
  }
  return series
}

function binLabels(option: EChartsOption): readonly unknown[] {
  const axis = Array.isArray(option.xAxis) ? option.xAxis[0] : option.xAxis
  return axis?.type === 'category' ? (axis.data ?? []) : []
}

describe('createHistogramChartOption', () => {
  const data = [
    { value: 1 },
    { value: 2 },
    { value: 2 },
    { value: 3 },
    { value: 10 }, // Outlier to stretch range
  ]

  it('should create a valid histogram option', () => {
    const option = createHistogramChartOption(data, 'value')

    expect(option).toBeDefined()
    expect(option.series).toBeDefined()
    expect(option.series).toHaveLength(1)

    const series = firstBarSeries(option)
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.type).toBe('bar')
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.barCategoryGap).toBe(0)
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toBeDefined()

    // Sturges' rule gives 4 bins of 2.25, and the nearest round width is 2.
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toEqual([1, 3, 0, 0, 0, 1])
    expect(binLabels(option)).toEqual(['0 - 2', '2 - 4', '4 - 6', '6 - 8', '8 - 10', '10 - 12'])
  })

  it('leaves the bar color to the theme', () => {
    expect(firstBarSeries(createHistogramChartOption(data, 'value'))?.itemStyle).toBeUndefined()
  })

  it.each([
    { name: 'large values', values: [1200, 5400, 9800, 15_300], first: '0 - 5000' },
    { name: 'small fractions', values: [0.011, 0.034, 0.052], first: '0.01 - 0.02' },
    { name: 'negative values', values: [-12, -3, 4, 18], first: '-20 - -10' },
  ])('uses round limits for $name', ({ values, first }) => {
    const option = createHistogramChartOption(
      values.map(value => ({ value })),
      'value',
    )
    expect(binLabels(option)[0]).toBe(first)
  })

  it('puts a value on a limit in the bin that starts there', () => {
    const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]
    const option = createHistogramChartOption(
      values.map(value => ({ value })),
      'value',
      { binWidth: 0.1 },
    )
    expect(firstBarSeries(option)?.data).toEqual([1, 1, 1, 1, 1, 2])
  })

  it('should respect custom binCount', () => {
    const option = createHistogramChartOption(data, 'value', { binCount: 2 })
    const series = firstBarSeries(option)

    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toHaveLength(2)
    // range = 9. width = 4.5.
    // Bin 0: 1.0 - 5.5. (1, 2, 2, 3) -> 4
    // Bin 1: 5.5 - 10.0. (10) -> 1
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toEqual([4, 1])
  })

  it('should respect custom binWidth', () => {
    // range 9. binWidth 3.
    // bins should be ceil(9/3) = 3.
    const option = createHistogramChartOption(data, 'value', { binWidth: 3 })
    const series = firstBarSeries(option)

    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toHaveLength(3)
    // Bin 0: 1.00 - 4.00. (1, 2, 2, 3) -> 4
    // Bin 1: 4.00 - 7.00. () -> 0
    // Bin 2: 7.00 - 10.00. (10) -> 1
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toEqual([4, 0, 1])
  })

  it('should handle single value (zero range)', () => {
    const singleData = [{ value: 5 }, { value: 5 }, { value: 5 }]
    const option = createHistogramChartOption(singleData, 'value')
    const series = firstBarSeries(option)

    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toEqual([3])
    expect(binLabels(option)).toEqual(['5 - 6'])
  })

  it('should handle empty data', () => {
    const option = createHistogramChartOption([], 'value')
    expect(option).toEqual({})
  })

  it('should filter non-numeric values', () => {
    const mixedData = [{ value: 1 }, { value: 'a' }, { value: null }, { value: NaN }, { value: 2 }]
    const option = createHistogramChartOption(mixedData, 'value', { binCount: 2 })
    const series = firstBarSeries(option)

    // n=2 (1, 2). range=1. width=0.5
    // Bin 0: 1 - 1.5. (1) -> 1
    // Bin 1: 1.5 - 2.0. (2) -> 1
    // @ts-expect-error - suppress strictNullChecks in tests
    expect(series.data).toEqual([1, 1])
  })

  it('puts the ranges on the y axis when the axes are flipped', () => {
    const rows = [{ v: 1 }, { v: 2 }, { v: 2 }, { v: 9 }]
    const upright = createHistogramChartOption(rows, 'v', { xAxisLabel: 'Value' })
    const flipped = createHistogramChartOption(rows, 'v', { xAxisLabel: 'Value', flipAxis: true })

    expect(flipped.yAxis).toMatchObject({ type: 'category', name: 'Value' })
    expect(flipped.xAxis).toMatchObject({ type: 'value', name: 'Frequency' })
    expect(flipped.series).toEqual(upright.series)
  })
})
