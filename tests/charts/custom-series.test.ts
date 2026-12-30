import { beforeAll, describe, expect, test } from 'bun:test'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import * as R from 'remeda'
import { CUSTOM_SERIES } from '../../src/charts/custom-series/custom-series'
import { formatErrorMessage } from '../../src/views/error-message'

type Row = Readonly<Record<string, unknown>>
type SeriesPatch = Readonly<Record<string, unknown>>

const COLOR = '#123456'
const SIZE = 400

beforeAll(() => {
  CUSTOM_SERIES.forEach(({ name, renderItem }) => {
    echarts.registerCustomSeries(name, renderItem)
  })
})

/** Draws one series on axes from 0 to 10 without margins, so 40 pixels are one unit. */
function render(rows: readonly Row[], series: SeriesPatch, axes: EChartsOption = {}): string {
  const chart = echarts.init(null, null, {
    renderer: 'svg',
    ssr: true,
    width: SIZE,
    height: SIZE,
  })
  try {
    const hiddenAxis = { min: 0, max: 10, show: false }
    chart.setOption({
      animation: false,
      grid: { top: 0, right: 0, bottom: 0, left: 0, outerBoundsMode: 'none' },
      xAxis: hiddenAxis,
      yAxis: hiddenAxis,
      ...axes,
      dataset: { source: rows.map(row => ({ ...row })) },
      series: { type: 'custom', itemStyle: { color: COLOR }, ...series },
    })
    return chart.renderToSVGString()
  } finally {
    chart.dispose()
  }
}

type Point = readonly [x: number, y: number]

function readPoints(coordinates: string): readonly Point[] {
  return [...coordinates.matchAll(/([a-zA-Z]?)(-?[\d.]+)[ ,](-?[\d.]+)/g)].reduce<readonly Point[]>(
    (points, [, command, x, y]) => {
      const [lastX, lastY] = command === 'l' ? (points.at(-1) ?? [0, 0]) : [0, 0]
      return [...points, [lastX + Number(x), lastY + Number(y)]]
    },
    [],
  )
}

/** Returns the points of each shape that has the color of the series. */
function readShapes(svg: string): readonly (readonly Point[])[] {
  return [...svg.matchAll(/<(?:path|polygon) ([^>]*)>/g)]
    .map(([, attributes = '']) => attributes)
    .filter(attributes => attributes.includes(COLOR))
    .map(attributes => readPoints(/(?:^| )(?:d|points)="([^"]*)"/.exec(attributes)?.[1] ?? ''))
}

function readBox(points: readonly Point[]) {
  const xValues = points.map(([x]) => x)
  const yValues = points.map(([, y]) => y)
  return {
    left: Math.round(Math.min(...xValues)),
    right: Math.round(Math.max(...xValues)),
    top: Math.round(Math.min(...yValues)),
    bottom: Math.round(Math.max(...yValues)),
  }
}

const CATEGORY_X: EChartsOption = { xAxis: { type: 'category', show: false } }

describe('chartkit:errorBar', () => {
  const renderItem = 'chartkit:errorBar'

  test('draws a vertical bar with two caps', () => {
    const svg = render([{ x: 5, low: 2, high: 8 }], {
      renderItem,
      itemPayload: { capWidth: 20 },
      encode: { x: 'x', y: ['low', 'high'] },
    })

    expect(readShapes(svg)).toHaveLength(3)
    expect(readBox(readShapes(svg).flat())).toEqual({ left: 190, right: 210, top: 80, bottom: 320 })
  })

  test('draws a horizontal bar for two x properties', () => {
    const svg = render([{ y: 5, low: 2, high: 8 }], {
      renderItem,
      itemPayload: { capWidth: 20 },
      encode: { x: ['low', 'high'], y: 'y' },
    })

    expect(readBox(readShapes(svg).flat())).toEqual({ left: 80, right: 320, top: 190, bottom: 210 })
  })

  test('draws nothing for a note without a value', () => {
    const svg = render(
      [
        { x: 'A', low: 2, high: null },
        { x: 'B', low: 2, high: 3 },
      ],
      { renderItem, encode: { x: 'x', y: ['low', 'high'] } },
      CATEGORY_X,
    )

    expect(readShapes(svg)).toHaveLength(3)
  })
})

describe('chartkit:rect', () => {
  const renderItem = 'chartkit:rect'
  const itemPayload = { radius: 0, bandWidth: 0.5 }

  test('fills the area between two x values and two y values', () => {
    const svg = render([{ from: 1, to: 4, low: 5, high: 6 }], {
      renderItem,
      itemPayload,
      encode: { x: ['from', 'to'], y: ['low', 'high'] },
    })

    expect(readBox(readShapes(svg).flat())).toEqual({ left: 40, right: 160, top: 160, bottom: 200 })
    expect(readShapes(svg)).toHaveLength(1)
  })

  test('shows the text properties when there is sufficient space', () => {
    const rows = [
      { from: 0, to: 5, y: 3, name: 'Wide' },
      { from: 6, to: 6.2, y: 3, name: 'Narrow' },
    ]

    const svg = render(rows, {
      renderItem,
      itemPayload,
      encode: { x: ['from', 'to'], y: 'y', text: 'name' },
    })

    expect(svg).toContain('Wide')
    expect(svg).not.toContain('Narrow')
  })
})

describe('chartkit:arrow', () => {
  test.each([
    [0, 'top'],
    [90, 'right'],
    [180, 'bottom'],
    [270, 'left'],
  ])('points at %i degrees to the %s', (direction, side) => {
    const svg = render([{ x: 5, y: 5, direction }], {
      renderItem: 'chartkit:arrow',
      itemPayload: { size: 40 },
      encode: { x: 'x', y: 'y', angle: 'direction' },
    })
    // The first point of the outline is the tip.
    const [tipX = 0, tipY = 0] = readShapes(svg)[0]?.[0] ?? []

    expect([Math.round(tipX), Math.round(tipY)]).toEqual(
      { top: [200, 180], right: [220, 200], bottom: [200, 220], left: [180, 200] }[side] ?? [],
    )
  })
})

describe('chartkit:ohlc', () => {
  test('uses a different color when the price falls', () => {
    const svg = render(
      [
        { day: 'Mon', open: 2, close: 5, low: 1, high: 6 },
        { day: 'Tue', open: 5, close: 3, low: 2, high: 7 },
      ],
      {
        renderItem: 'chartkit:ohlc',
        itemPayload: { downColor: '#ff0000' },
        encode: { x: 'day', y: ['open', 'close', 'low', 'high'] },
      },
      CATEGORY_X,
    )

    expect(readShapes(svg)).toHaveLength(3)
    expect(svg.match(/#ff0000/g)).toHaveLength(3)
  })
})

describe('chartkit:sector and chartkit:hexagon', () => {
  test('draws one cell for each note on polar axes', () => {
    const rows = ['Mon', 'Tue'].flatMap(day => ['AM', 'PM'].map(time => ({ day, time })))

    const svg = render(
      rows,
      {
        renderItem: 'chartkit:sector',
        coordinateSystem: 'polar',
        encode: { radius: 'day', angle: 'time' },
      },
      {
        polar: {},
        radiusAxis: { type: 'category', show: false },
        angleAxis: { type: 'category', show: false },
      },
    )

    expect(R.unique(readShapes(svg).map(points => JSON.stringify(points)))).toHaveLength(4)
  })

  test('draws a cell with the given size in axis units', () => {
    const svg = render([{ x: 5, y: 5 }], {
      renderItem: 'chartkit:hexagon',
      itemPayload: { width: 2, height: 4 },
      encode: { x: 'x', y: 'y' },
    })

    expect(readBox(readShapes(svg).flat())).toEqual({
      left: 160,
      right: 240,
      top: 120,
      bottom: 280,
    })
  })

  test('tells the user which setting is missing', () => {
    const readError = (): string => {
      try {
        return render([{ x: 5, y: 5 }], {
          renderItem: 'chartkit:hexagon',
          encode: { x: 'x', y: 'y' },
        })
      } catch (error: unknown) {
        return formatErrorMessage(error, 'unknown')
      }
    }

    expect(readError()).toContain('width')
  })
})
