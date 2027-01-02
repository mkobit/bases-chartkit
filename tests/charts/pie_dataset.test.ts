import { describe, it, expect } from 'bun:test'
import { init } from 'echarts'
import { createPieChartOption } from '../../src/charts/transformers/pie'
import type { EChartsOption, PieSeriesOption } from 'echarts'

// EChartsOption['series'] is a `type`-discriminated union, so checking the
// literal `type` narrows `series` to PieSeriesOption -- no cast needed.
function firstPieSeries(option: EChartsOption): PieSeriesOption {
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  if (series?.type !== 'pie') {
    throw new Error(`expected a pie series, got ${String(series?.type)}`)
  }
  return series
}

describe('Pie Chart Transformer (Dataset Architecture)', () => {
  const data = [
    { name: 'Item A', value: 10 },
    { name: 'Item B', value: 20 },
  ]

  it('should create a pie chart using dataset', () => {
    const option = createPieChartOption(data, 'name', 'value')

    expect(option.dataset).toBeDefined()
    // Check source dataset
    const dataset = Array.isArray(option.dataset) ? option.dataset[0] : option.dataset
    expect(dataset).toHaveProperty('source')

    // @ts-expect-error - suppress strictNullChecks in tests
    expect(dataset.source).toHaveLength(2)

    // Check series
    const series = firstPieSeries(option)
    expect(series).toBeDefined()
    expect(series.type).toBe('pie')
    expect(series.datasetIndex).toBe(0)
    expect(series.encode).toEqual({ itemName: 'name', value: 'value' })
  })
})

describe('pie slice labels with a side legend', () => {
  const categories = Array.from({ length: 16 }, (_, index) => ({
    name: `${index + 1} International science fiction and speculative literature`,
    value: 10 + (index % 3),
  }))

  // Charts narrower than NARROW_CHART_WIDTH_PX (400 px) hide slice labels when a legend is shown.
  it.each([
    { position: 'left', width: 960 },
    { position: 'right', width: 960 },
    { position: 'left', width: 400 },
    { position: 'right', width: 400 },
  ] as const)(
    'fits all names inside a $width px chart with a $position legend',
    ({ position, width }) => {
      const option = createPieChartOption(categories, 'name', 'value', {
        legend: true,
        legendPosition: position,
        containerWidth: width,
      })
      const legend = Array.isArray(option.legend) ? option.legend[0] : option.legend
      // Identify the two sets of rendered names by color, without relying on the
      // renderer's incidental draw order or exact pixel metrics.
      const legendColor = '#123456'
      const chart = init(null, undefined, { renderer: 'svg', ssr: true, width, height: 360 })
      try {
        chart.setOption({
          ...option,
          animation: false,
          legend: { ...legend, textStyle: { ...legend?.textStyle, color: legendColor } },
        })
        chart.renderToSVGString()
        const names = chart
          .getZr()
          .storage.getDisplayList()
          .flatMap(element => {
            if (
              element.type !== 'tspan' ||
              typeof element.style['text'] !== 'string' ||
              !/^\d+ /.test(element.style['text'])
            ) {
              return []
            }
            const rect = element.getBoundingRect().clone()
            rect.applyTransform(element.transform)
            return [
              {
                left: rect.x,
                right: rect.x + rect.width,
                isLegend: element.style['fill'] === legendColor,
              },
            ]
          })
        const legendNames = names.filter(name => name.isLegend)
        const sliceNames = names.filter(name => !name.isLegend)
        expect(legendNames).toHaveLength(16)
        expect(sliceNames).toHaveLength(16)
        const [left, right] =
          position === 'left' ? [legendNames, sliceNames] : [sliceNames, legendNames]
        expect(Math.min(...left.map(name => name.left))).toBeGreaterThanOrEqual(0)
        expect(Math.max(...right.map(name => name.right))).toBeLessThanOrEqual(width)
        expect(Math.max(...left.map(name => name.right))).toBeLessThan(
          Math.min(...right.map(name => name.left)),
        )
      } finally {
        chart.dispose()
      }
    },
  )

  it('gives the pie more space when the legend names are short', () => {
    const reservedSpace = (rows: readonly { readonly name: string; readonly value: number }[]) => {
      const option = createPieChartOption(rows, 'name', 'value', {
        legend: true,
        legendPosition: 'right',
        containerWidth: 960,
      })
      const series = Array.isArray(option.series) ? option.series[0] : option.series
      return series?.type === 'pie' ? Number(series.right) : Number.NaN
    }
    const short = reservedSpace([
      { name: 'Design', value: 3 },
      { name: 'Sales', value: 5 },
    ])
    expect(short).toBeGreaterThan(0)
    expect(short).toBeLessThan(reservedSpace(categories))
  })
})
