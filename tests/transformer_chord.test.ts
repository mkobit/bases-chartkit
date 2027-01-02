import { describe, expect, it } from 'bun:test'
import { init, type ChordSeriesOption, type EChartsOption } from 'echarts'
import { transformDataToChartOption, type ChordTransformerOptions } from '../src/charts/transformer'

const FLOWS = [
  { from: 'North', to: 'South', visits: 12 },
  { from: 'South', to: 'North', visits: 7 },
  { from: 'North', to: 'East', visits: 5 },
]

function chordOption(
  rows: readonly Readonly<Record<string, unknown>>[],
  options: ChordTransformerOptions = { valueProp: 'visits' },
): EChartsOption {
  return transformDataToChartOption(rows, 'from', 'to', 'chord', options)
}

function chordSeries(option: EChartsOption): ChordSeriesOption {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  if (series?.type !== 'chord') {
    throw new Error(`expected a chord series, got ${String(series?.type)}`)
  }
  return series
}

function drawSvg(option: EChartsOption, width = 800): string {
  const chart = init(null, undefined, { renderer: 'svg', ssr: true, width, height: 480 })
  try {
    chart.setOption({ ...option, animation: false })
    return chart.renderToSVGString()
  } finally {
    chart.dispose()
  }
}

describe('chord transformer', () => {
  it('keeps flows in both directions between two nodes', () => {
    const series = chordSeries(chordOption(FLOWS))

    expect(series.data).toEqual([{ name: 'North' }, { name: 'South' }, { name: 'East' }])
    expect(series.links).toEqual([
      { source: 'North', target: 'South', value: 12 },
      { source: 'South', target: 'North', value: 7 },
      { source: 'North', target: 'East', value: 5 },
    ])
  })

  it('counts each flow as 1 without a value property', () => {
    const series = chordSeries(chordOption(FLOWS, {}))
    expect(series.links).toEqual([
      { source: 'North', target: 'South', value: 1 },
      { source: 'South', target: 'North', value: 1 },
      { source: 'North', target: 'East', value: 1 },
    ])
  })

  it('skips rows without a source or target, and negative flows', () => {
    const series = chordSeries(
      chordOption([
        ...FLOWS,
        { from: null, to: 'South', visits: 3 },
        { from: 'West', visits: 3 },
        { from: 'West', to: 'North', visits: -4 },
      ]),
    )
    expect(series.links).toHaveLength(3)
    expect(series.data).toHaveLength(3)
  })

  it.each([
    ['flows in both directions', FLOWS],
    ['a flow back to the same node', [...FLOWS, { from: 'East', to: 'East', visits: 2 }]],
    ['only zero values', FLOWS.map(flow => ({ ...flow, visits: 0 }))],
  ])('draws %s with a label for each node', (_name, rows) => {
    const svg = drawSvg(chordOption(rows))
    expect(svg).not.toContain('NaN')
    for (const name of ['North', 'South', 'East']) {
      expect(svg).toContain(`>${name}</text>`)
    }
  })

  it('shortens long names in a narrow chart', () => {
    const longName = 'Old harbor and market district'
    const rows = [...FLOWS, { from: longName, to: 'North', visits: 6 }]
    const draw = (containerWidth: number) =>
      drawSvg(chordOption(rows, { valueProp: 'visits', containerWidth }), containerWidth)

    expect(draw(800)).toContain(longName)
    expect(draw(360)).not.toContain(longName)
  })

  it('uses the value format in the tooltip', () => {
    const { tooltip } = chordOption(FLOWS, { valueProp: 'visits', valueFormat: '{value} visits' })
    const formatter = tooltip && 'formatter' in tooltip ? tooltip.formatter : undefined
    if (typeof formatter !== 'function') {
      throw new Error('expected a tooltip formatter')
    }
    const text: unknown = Reflect.apply(formatter, undefined, [
      { name: 'North > South', value: 12 },
      '',
    ])
    expect(text).toBe('North &gt; South : 12 visits')
  })
})
