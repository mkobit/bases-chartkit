import { describe, it, expect } from 'bun:test'
import type {
  BarSeriesOption,
  EChartsOption,
  GraphSeriesOption,
  ScatterSeriesOption,
} from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import { DEFAULT_MAX_CHART_ROWS } from '../../src/constants'
import type { BasesDatasetEntryLike } from '../../src/charts/dataset'
import { serializeBasesDataset } from '../../src/charts/dataset'
import { minMax } from '../../src/charts/transformers/bases-values'
import { createCartesianChartOption } from '../../src/charts/transformers/cartesian'
import { createScatterChartOption } from '../../src/charts/transformers/scatter'
import { hasSankeyCycle } from '../../src/charts/transformers/sankey'
import { createGraphChartOption, MAX_GRAPH_NODES } from '../../src/charts/transformers/graph'
import {
  createHistogramChartOption,
  MAX_HISTOGRAM_BINS,
} from '../../src/charts/transformers/histogram'
import { createGanttChartOption, MAX_GANTT_LANES } from '../../src/charts/transformers/gantt'

const CI_BUDGET_MS = 2_000

function measureMs<T>(fn: () => T): { readonly result: T; readonly elapsedMs: number } {
  const start = performance.now()
  const result = fn()
  return { result, elapsedMs: performance.now() - start }
}

function firstGraphSeries(option: EChartsOption): GraphSeriesOption | undefined {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  return series?.type === 'graph' ? series : undefined
}

function firstBarSeries(option: EChartsOption): BarSeriesOption | undefined {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  return series?.type === 'bar' ? series : undefined
}

function firstScatterSeries(option: EChartsOption): ScatterSeriesOption | undefined {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  return series?.type === 'scatter' ? series : undefined
}

function firstSeries(option: EChartsOption) {
  return Array.isArray(option.series) ? option.series[0] : option.series
}

describe('Runtime performance regression suite', () => {
  it('computes minMax on 100,000 numbers without stack overflow within budget', () => {
    const values = Array.from({ length: 100_000 }, (_, i) => (i % 2 === 0 ? i : -i))
    const { result, elapsedMs } = measureMs(() => minMax(values))

    expect(result).toEqual({ min: -99_999, max: 99_998 })
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('runs iterative sankey cycle checks on 10,000-node chains in linear time', () => {
    const acyclic = Array.from({ length: 10_000 }, (_, i) => ({
      source: `S-${i}`,
      target: `S-${i + 1}`,
    }))
    const cyclic = [...acyclic, { source: 'S-10000', target: 'S-0' }]

    const acyclicRun = measureMs(() => hasSankeyCycle(acyclic, 'source', 'target'))
    const cyclicRun = measureMs(() => hasSankeyCycle(cyclic, 'source', 'target'))

    expect(acyclicRun.result).toBe(false)
    expect(cyclicRun.result).toBe(true)
    expect(acyclicRun.elapsedMs).toBeLessThan(CI_BUDGET_MS)
    expect(cyclicRun.elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('bounds graph transformer to MAX_GRAPH_NODES on 5,000 weighted links within budget', () => {
    const rows = Array.from({ length: 5_000 }, (_, i) => ({
      source: `Node-${i}`,
      target: `Node-${i + 1}`,
      weight: (i % 25) + 1,
    }))

    const { result, elapsedMs } = measureMs(() =>
      createGraphChartOption(rows, 'source', 'target', { valueProp: 'weight' }),
    )
    const series = firstGraphSeries(result)

    expect(series?.type).toBe('graph')
    expect(Array.isArray(series?.data) ? series.data.length : 0).toBe(MAX_GRAPH_NODES)
    expect(series?.force?.layoutAnimation).toBe(false)
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('buckets 10,000 histogram values with tiny binWidth in O(N) within budget', () => {
    const rows = Array.from({ length: 10_000 }, (_, i) => ({ value: i * 10 }))

    const { result, elapsedMs } = measureMs(() =>
      createHistogramChartOption(rows, 'value', { binWidth: 0.001 }),
    )
    const series = firstBarSeries(result)
    const counts = (series?.data ?? []).map(Number)

    expect(counts).toHaveLength(MAX_HISTOGRAM_BINS)
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(10_000)
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('bounds gantt custom ticks and lanes on 5,000 rows spanning 50 years within budget', () => {
    const rows = Array.from({ length: 5_000 }, (_, i) => {
      const year = 1976 + (i % 50)
      return {
        task: `Task-${i % 100}`,
        start: `${year}-01-01`,
        end: `${year}-01-15`,
      }
    })

    const { result, elapsedMs } = measureMs(() =>
      createGanttChartOption(rows, {
        taskProp: 'task',
        startProp: 'start',
        endProp: 'end',
        xAxisFormat: 'YYYY-MM',
      }),
    )

    const xAxis = Array.isArray(result.xAxis) ? result.xAxis[0] : result.xAxis
    expect(xAxis?.type).toBe('value')
    if (xAxis?.type === 'value') {
      expect(xAxis.axisLabel?.customValues).toBeUndefined()
    }
    const seriesList = Array.isArray(result.series) ? result.series : []
    expect(seriesList.length).toBeLessThanOrEqual(MAX_GANTT_LANES * 2)
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('transforms 5,000 cartesian bar and line rows with large/progressive options within budget', () => {
    const rows = Array.from({ length: 5_000 }, (_, i) => ({
      x: `Cat-${i}`,
      y: i % 100,
    }))

    const barRun = measureMs(() => createCartesianChartOption(rows, 'x', 'y', 'bar'))
    const lineRun = measureMs(() => createCartesianChartOption(rows, 'x', 'y', 'line'))

    const barSeries = firstBarSeries(barRun.result)
    const lineSeries = firstSeries(lineRun.result)

    expect(barSeries?.large).toBe(true)
    expect(barSeries?.largeThreshold).toBe(2_000)
    expect(barSeries?.progressive).toBe(4_000)
    expect(lineSeries?.progressive).toBe(4_000)
    expect(barRun.elapsedMs).toBeLessThan(CI_BUDGET_MS)
    expect(lineRun.elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('transforms 5,000 scatter rows with large/progressive options within budget', () => {
    const rows = Array.from({ length: 5_000 }, (_, i) => ({
      x: i,
      y: (i * 7) % 1_000,
      size: (i % 50) + 1,
    }))

    const { result, elapsedMs } = measureMs(() =>
      createScatterChartOption(rows, 'x', 'y', { sizeProp: 'size' }),
    )
    const series = firstScatterSeries(result)

    expect(series?.large).toBe(true)
    expect(series?.largeThreshold).toBe(2_000)
    expect(series?.progressive).toBe(4_000)
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })

  it('truncates 10,000 dataset entries lazily at DEFAULT_MAX_CHART_ROWS within budget', () => {
    let getValueCalls = 0
    const entries: readonly BasesDatasetEntryLike[] = Array.from({ length: 10_000 }, (_, i) => ({
      file: { path: `Notes/Item-${i}.md` },
      getValue: () => {
        getValueCalls += 1
        return i
      },
    }))
    const props: readonly BasesPropertyId[] = ['note.score']

    const { result, elapsedMs } = measureMs(() => serializeBasesDataset(entries, props))

    expect(result.source).toHaveLength(DEFAULT_MAX_CHART_ROWS)
    expect(getValueCalls).toBe(DEFAULT_MAX_CHART_ROWS)
    expect(elapsedMs).toBeLessThan(CI_BUDGET_MS)
  })
})
