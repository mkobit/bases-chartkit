import { describe, expect, it } from 'bun:test'
import { init } from 'echarts'
import type { EChartsOption } from 'echarts'
import type { PieTransformerOptions } from '../../../src/charts/transformers/pie'
import { createGraphChartOption } from '../../../src/charts/transformers/graph'
import { createPieChartOption } from '../../../src/charts/transformers/pie'
import { RESIZE_RECALC_WIDTH_DELTA_PX } from '../../../src/views/chart-resize'

/** Lowest edge of the copy and fullscreen buttons in `styles.css`. */
const TOOLBAR_BOTTOM = 36
/** Space from the right edge of the chart to the left edge of the same buttons. */
const TOOLBAR_WIDTH = 68
const LEGEND_COLOR = '#123456'

interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** Draws the chart, then changes its size, and finds each element that `fill` colors. */
function drawnBoxes(
  option: EChartsOption,
  width: number,
  height: number,
  isWanted: (type: string, fill: unknown) => boolean,
  resizedWidth = width,
): readonly Box[] {
  const chart = init(null, undefined, { renderer: 'svg', ssr: true, width, height })
  try {
    chart.setOption({ ...option, animation: false })
    chart.resize({ width: resizedWidth, height })
    chart.renderToSVGString()
    return chart
      .getZr()
      .storage.getDisplayList()
      .flatMap(element => {
        if (!isWanted(element.type, element.style['fill'])) {
          return []
        }
        const rect = element.getBoundingRect().clone()
        rect.applyTransform(element.transform)
        return [rect]
      })
  } finally {
    chart.dispose()
  }
}

function pieOption(entryCount: number, options: PieTransformerOptions): EChartsOption {
  const rows = Array.from({ length: entryCount }, (_, index) => ({
    name: `Genre ${index + 1}`,
    value: 10,
  }))
  const option = createPieChartOption(rows, 'name', 'value', { legend: true, ...options })
  const legend = Array.isArray(option.legend) ? option.legend[0] : option.legend
  return {
    ...option,
    legend: {
      ...legend,
      textStyle: { ...legend?.textStyle, color: LEGEND_COLOR },
      pageIconColor: LEGEND_COLOR,
      pageIconInactiveColor: LEGEND_COLOR,
    },
  }
}

function legendTextTops(entryCount: number, height: number): readonly number[] {
  return drawnBoxes(
    pieOption(entryCount, { legendPosition: 'right', containerWidth: 960 }),
    960,
    height,
    (type, fill) => type === 'tspan' && fill === LEGEND_COLOR,
  ).map(box => box.y)
}

describe('top legend', () => {
  // The page controls are the last legend elements that ECharts does not clip.
  const pageIcons = (width: number, resizedWidth = width) =>
    drawnBoxes(
      pieOption(40, { legendPosition: 'top', containerWidth: width }),
      width,
      480,
      (type, fill) => type !== 'tspan' && fill === LEGEND_COLOR,
      resizedWidth,
    )

  it.each([400, 668, 1400])('keeps page controls left of the toolbar at %d px', width => {
    const icons = pageIcons(width)
    expect(icons.length).toBeGreaterThan(0)
    expect(Math.max(...icons.map(box => box.x + box.width))).toBeLessThan(width - TOOLBAR_WIDTH)
  })

  it('keeps page controls left of the toolbar after a resize that keeps the option', () => {
    const resizedWidth = 668 - RESIZE_RECALC_WIDTH_DELTA_PX + 1
    const icons = pageIcons(668, resizedWidth)
    expect(icons.length).toBeGreaterThan(0)
    expect(Math.max(...icons.map(box => box.x + box.width))).toBeLessThan(
      resizedWidth - TOOLBAR_WIDTH,
    )
  })
})

describe('top legend that fits beside the toolbar', () => {
  it('shows all entries without page controls', () => {
    const texts = drawnBoxes(
      pieOption(6, { legendPosition: 'top', containerWidth: 668 }),
      668,
      480,
      (type, fill) => type === 'tspan' && fill === LEGEND_COLOR,
    )
    expect(texts).toHaveLength(6)
    expect(Math.max(...texts.map(box => box.x + box.width))).toBeLessThan(668 - TOOLBAR_WIDTH)
  })
})

describe('graph with a side legend', () => {
  const rows = Array.from({ length: 12 }, (_, index) => ({
    source: `Node ${index}`,
    target: `Node ${(index + 1) % 12}`,
    tier: index % 2 === 0 ? 'Observability' : 'Database',
  }))
  const averageCenter = (legendPosition: 'left' | 'right' | 'top'): number => {
    const option = createGraphChartOption(rows, 'source', 'target', {
      legend: true,
      legendPosition,
      containerWidth: 700,
      categoryProp: 'tier',
    })
    const series = Array.isArray(option.series) ? option.series[0] : option.series
    const nodes = drawnBoxes(
      {
        ...option,
        legend: { show: false },
        series: {
          ...(series?.type === 'graph' ? series : {}),
          type: 'graph',
          force: { initLayout: 'circular', layoutAnimation: false },
          categories: [
            { name: 'Database', itemStyle: { color: LEGEND_COLOR } },
            { name: 'Observability', itemStyle: { color: LEGEND_COLOR } },
          ],
        },
      },
      700,
      480,
      (type, fill) => type !== 'tspan' && fill === LEGEND_COLOR,
    )
    expect(nodes).toHaveLength(12)
    return nodes.reduce((sum, box) => sum + box.x + box.width / 2, 0) / nodes.length
  }

  it('moves the nodes away from the legend', () => {
    expect(averageCenter('top')).toBeCloseTo(350, -1)
    expect(averageCenter('right')).toBeLessThan(300)
    expect(averageCenter('left')).toBeGreaterThan(400)
  })
})

describe('right legend', () => {
  it.each([360, 620])('starts below the toolbar when it is longer than a %d px chart', height => {
    expect(Math.min(...legendTextTops(40, height))).toBeGreaterThan(TOOLBAR_BOTTOM)
  })

  it('stays in the vertical center when it is short', () => {
    const tops = legendTextTops(3, 360)
    const middle = tops[1] ?? 0
    expect(tops).toHaveLength(3)
    expect(Math.abs(middle - 180)).toBeLessThan(15)
  })
})
