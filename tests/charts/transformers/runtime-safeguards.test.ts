import { describe, it, expect } from 'bun:test'
import type { BarSeriesOption, EChartsOption, GraphSeriesOption } from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import { DEFAULT_MAX_CHART_ROWS } from '../../../src/constants'
import { serializeBasesDataset, type BasesDatasetEntryLike } from '../../../src/charts/dataset'
import { minMax } from '../../../src/charts/transformers/bases-values'
import { hasSankeyCycle } from '../../../src/charts/transformers/sankey'
import {
  createGraphChartOption,
  GRAPH_FORCE_ANIMATION_NODE_LIMIT,
  MAX_GRAPH_NODES,
} from '../../../src/charts/transformers/graph'
import {
  createHistogramChartOption,
  MAX_HISTOGRAM_BINS,
} from '../../../src/charts/transformers/histogram'
import {
  createGanttChartOption,
  MAX_GANTT_CUSTOM_TICKS,
  MAX_GANTT_LANES,
} from '../../../src/charts/transformers/gantt'

function firstGraphSeries(option: EChartsOption): GraphSeriesOption {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  if (series?.type !== 'graph') {
    throw new Error(`expected graph series, got ${String(series?.type)}`)
  }
  return series
}

function firstBarSeries(option: EChartsOption): BarSeriesOption {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  if (series?.type !== 'bar') {
    throw new Error(`expected bar series, got ${String(series?.type)}`)
  }
  return series
}

describe('minMax single-pass helper', () => {
  it('returns undefined for an empty array', () => {
    expect(minMax([])).toBeUndefined()
  })

  it('computes min and max for single and multi-value arrays', () => {
    expect(minMax([42])).toEqual({ min: 42, max: 42 })
    expect(minMax([-10, 5, 0, 99, -25, 3])).toEqual({ min: -25, max: 99 })
  })

  it('handles 200,000 values without overflowing the call stack', () => {
    const values = Array.from({ length: 200_000 }, (_, i) => i - 50_000)
    expect(minMax(values)).toEqual({ min: -50_000, max: 149_999 })
  })
})

describe('sankey iterative cycle detection', () => {
  it('handles a 15,000-node acyclic chain without stack overflow', () => {
    const chain = Array.from({ length: 15_000 }, (_, i) => ({
      source: `N${i}`,
      target: `N${i + 1}`,
    }))
    expect(hasSankeyCycle(chain, 'source', 'target')).toBe(false)
  })

  it('detects a cycle in a 15,000-node chain', () => {
    const chain = [
      ...Array.from({ length: 15_000 }, (_, i) => ({
        source: `N${i}`,
        target: `N${i + 1}`,
      })),
      { source: 'N15000', target: 'N0' },
    ]
    expect(hasSankeyCycle(chain, 'source', 'target')).toBe(true)
  })
})

describe('graph transformer safeguards', () => {
  it('caps nodes at MAX_GRAPH_NODES, drops dangling links, and disables force layoutAnimation above limit', () => {
    const totalLinks = MAX_GRAPH_NODES + 150
    const data = Array.from({ length: totalLinks }, (_, i) => ({
      source: `Node-${i}`,
      target: `Node-${i + 1}`,
      weight: (i % 10) + 1,
    }))

    const option = createGraphChartOption(data, 'source', 'target', { valueProp: 'weight' })
    const series = firstGraphSeries(option)
    const nodes = Array.isArray(series.data) ? series.data : []
    const links = Array.isArray(series.links) ? series.links : []

    expect(nodes).toHaveLength(MAX_GRAPH_NODES)
    const nodeNames = new Set(
      nodes
        .map(n => (typeof n === 'object' && n !== null && 'name' in n ? String(n.name) : ''))
        .filter(Boolean),
    )
    expect(
      links.every(link => nodeNames.has(String(link.source)) && nodeNames.has(String(link.target))),
    ).toBe(true)
    expect(series.force?.layoutAnimation).toBe(false)
  })

  it('keeps force layoutAnimation enabled at or below GRAPH_FORCE_ANIMATION_NODE_LIMIT', () => {
    const data = Array.from({ length: GRAPH_FORCE_ANIMATION_NODE_LIMIT - 1 }, (_, i) => ({
      source: `A-${i}`,
      target: `A-${i + 1}`,
    }))
    const option = createGraphChartOption(data, 'source', 'target')
    const series = firstGraphSeries(option)
    expect(series.force?.layoutAnimation).toBe(true)
  })
})

describe('histogram transformer safeguards', () => {
  it('clamps excessive binCount to MAX_HISTOGRAM_BINS and preserves total count', () => {
    const data = Array.from({ length: 1_000 }, (_, i) => ({ value: i }))
    const option = createHistogramChartOption(data, 'value', { binCount: 10_000 })
    const series = firstBarSeries(option)
    const counts = (series.data ?? []).map(Number)

    expect(counts).toHaveLength(MAX_HISTOGRAM_BINS)
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(1_000)
  })

  it('clamps tiny binWidth on a wide range to MAX_HISTOGRAM_BINS and preserves total count', () => {
    const data = [{ value: 0 }, { value: 500_000 }, { value: 1_000_000 }]
    const option = createHistogramChartOption(data, 'value', { binWidth: 0.001 })
    const series = firstBarSeries(option)
    const counts = (series.data ?? []).map(Number)

    expect(counts).toHaveLength(MAX_HISTOGRAM_BINS)
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(3)
  })
})

describe('gantt transformer safeguards', () => {
  it('omits customValues when month span exceeds MAX_GANTT_CUSTOM_TICKS', () => {
    const spanYears = Math.ceil(MAX_GANTT_CUSTOM_TICKS / 12) + 5
    const data = [
      { task: 'Early', start: '1990-01-01', end: '1990-02-01' },
      { task: 'Late', start: `${1990 + spanYears}-01-01`, end: `${1990 + spanYears}-02-01` },
    ]
    const option = createGanttChartOption(data, {
      taskProp: 'task',
      startProp: 'start',
      endProp: 'end',
      xAxisFormat: 'YYYY-MM',
    })

    const xAxis = Array.isArray(option.xAxis) ? option.xAxis[0] : option.xAxis
    expect(xAxis?.type).toBe('value')
    if (xAxis?.type === 'value') {
      expect(xAxis.axisLabel?.customValues).toBeUndefined()
    }
  })

  it('caps repeated-interval lanes per task at MAX_GANTT_LANES', () => {
    const data = Array.from({ length: MAX_GANTT_LANES + 15 }, (_, i) => ({
      task: 'Repeated',
      start: `2025-01-${String((i % 20) + 1).padStart(2, '0')}`,
      end: `2025-01-${String((i % 20) + 2).padStart(2, '0')}`,
    }))
    const option = createGanttChartOption(data, {
      taskProp: 'task',
      startProp: 'start',
      endProp: 'end',
    })
    const series = Array.isArray(option.series) ? option.series : []
    // Each lane emits one _start series and one duration series
    expect(series).toHaveLength(MAX_GANTT_LANES * 2)
  })
})

describe('serializeBasesDataset row cap', () => {
  it('caps rows lazily without invoking getValue on entries past maxRows', () => {
    let getValueCalls = 0
    const entries: readonly BasesDatasetEntryLike[] = Array.from({ length: 25 }, (_, i) => ({
      file: { path: `Note-${i}.md` },
      getValue: () => {
        getValueCalls += 1
        return i
      },
    }))
    const props: readonly BasesPropertyId[] = ['note.value']

    const dataset = serializeBasesDataset(entries, props, 10)
    expect(dataset.source).toHaveLength(10)
    expect(getValueCalls).toBe(10)
  })

  it('defaults to DEFAULT_MAX_CHART_ROWS when maxRows is omitted', () => {
    let getValueCalls = 0
    const entries: readonly BasesDatasetEntryLike[] = Array.from(
      { length: DEFAULT_MAX_CHART_ROWS + 20 },
      (_, i) => ({
        file: { path: `Note-${i}.md` },
        getValue: () => {
          getValueCalls += 1
          return i
        },
      }),
    )

    const dataset = serializeBasesDataset(entries, ['note.value'])
    expect(dataset.source).toHaveLength(DEFAULT_MAX_CHART_ROWS)
    expect(getValueCalls).toBe(DEFAULT_MAX_CHART_ROWS)
  })
})
