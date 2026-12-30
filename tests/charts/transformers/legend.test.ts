import { describe, expect, it } from 'bun:test'
import { init } from 'echarts'
import { createPieChartOption } from '../../../src/charts/transformers/pie'

/** Lowest edge of the copy and fullscreen buttons in `styles.css`. */
const TOOLBAR_BOTTOM = 36
const LEGEND_COLOR = '#123456'

function legendTextTops(entryCount: number, height: number): readonly number[] {
  const rows = Array.from({ length: entryCount }, (_, index) => ({
    name: `Genre ${index + 1}`,
    value: 10,
  }))
  const option = createPieChartOption(rows, 'name', 'value', {
    legend: true,
    legendPosition: 'right',
    containerWidth: 960,
  })
  const legend = Array.isArray(option.legend) ? option.legend[0] : option.legend
  const chart = init(null, undefined, { renderer: 'svg', ssr: true, width: 960, height })
  try {
    chart.setOption({
      ...option,
      animation: false,
      legend: { ...legend, textStyle: { ...legend?.textStyle, color: LEGEND_COLOR } },
    })
    chart.renderToSVGString()
    return chart
      .getZr()
      .storage.getDisplayList()
      .flatMap(element => {
        if (element.type !== 'tspan' || element.style['fill'] !== LEGEND_COLOR) {
          return []
        }
        const rect = element.getBoundingRect().clone()
        rect.applyTransform(element.transform)
        return [rect.y]
      })
  } finally {
    chart.dispose()
  }
}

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
