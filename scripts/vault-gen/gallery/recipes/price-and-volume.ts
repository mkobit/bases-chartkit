import * as fc from 'fast-check'
import * as R from 'remeda'
import type { FrontmatterRow } from '../../spec'
import { defineGalleryRecipe } from '../recipe'

const START_DATE = Temporal.PlainDate.from('2025-04-01')
const TRADING_DAYS = 60
const INITIAL_PRICE = 64
const BASE_VOLUME = 22_000

const TRADING_DATES: readonly Temporal.PlainDate[] = R.pipe(
  R.range(0, 100),
  R.map(offset => START_DATE.add({ days: offset })),
  R.filter(date => date.dayOfWeek <= 5),
  R.take(TRADING_DAYS),
)

interface SessionMove {
  readonly deltaTenths: number
  readonly lowWickTenths: number
  readonly highWickTenths: number
  readonly volumeJitter: number
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100
}

// `bases` holds the injected query rows. Both grids share the same
// `formula.TradingDay` category dimension, linked by `axisPointer` and
// `dataZoom` across x-axes 0 and 1.
const PRICE_AND_VOLUME_OPTION = `dataset:
  - id: bases
legend:
  top: 8
tooltip:
  trigger: axis
  axisPointer:
    type: cross
axisPointer:
  link:
    - xAxisIndex: all
grid:
  - left: 64
    right: 24
    top: 48
    height: 46%
  - left: 64
    right: 24
    top: 63%
    height: 18%
xAxis:
  - type: category
    gridIndex: 0
    boundaryGap: true
    axisLine: { onZero: false }
    axisTick: { show: false }
    splitLine: { show: false }
    axisLabel: { show: false }
  - type: category
    gridIndex: 1
    boundaryGap: true
    axisLine: { onZero: false }
    splitLine: { show: false }
    axisLabel: { hideOverlap: true }
yAxis:
  - type: value
    gridIndex: 0
    name: Price ($)
    scale: true
    splitArea: { show: true }
  - type: value
    gridIndex: 1
    name: Volume
    min: 0
    splitNumber: 2
    splitLine: { show: false }
dataZoom:
  - type: inside
    xAxisIndex: [0, 1]
    start: 40
    end: 100
  - type: slider
    xAxisIndex: [0, 1]
    left: 64
    right: 24
    bottom: 12
    height: 24
    start: 40
    end: 100
    showDetail: false
series:
  - name: Price
    type: candlestick
    datasetId: bases
    xAxisIndex: 0
    yAxisIndex: 0
    itemStyle:
      color: '#0072b2'
      color0: '#d55e00'
      borderColor: '#0072b2'
      borderColor0: '#d55e00'
    encode:
      x: formula.TradingDay
      y: [note.Open, note.Close, note.Low, note.High]
      tooltip: [note.Open, note.Close, note.Low, note.High]
  - name: Volume
    type: bar
    datasetId: bases
    xAxisIndex: 1
    yAxisIndex: 1
    itemStyle:
      color: '#5470c6'
    encode:
      x: formula.TradingDay
      y: note.Volume
      tooltip: note.Volume`

export const priceAndVolume = defineGalleryRecipe<readonly SessionMove[]>({
  id: 'price-and-volume',
  sourceIds: ['candlestick-touch'],
  categories: ['candlestick', 'dataZoom'],
  description:
    'Daily price candlesticks and trade volume on separate grids with synchronized zoom and crosshair.',
  notePrefix: 'Session',
  arbitrary: fc.array(
    fc.record({
      deltaTenths: fc.integer({ min: -35, max: 38 }),
      lowWickTenths: fc.integer({ min: 2, max: 18 }),
      highWickTenths: fc.integer({ min: 2, max: 18 }),
      volumeJitter: fc.integer({ min: -3500, max: 4500 }),
    }),
    { minLength: TRADING_DAYS, maxLength: TRADING_DAYS },
  ),
  toRows: moves =>
    R.zip(TRADING_DATES, moves).reduce<{
      readonly price: number
      readonly rows: readonly FrontmatterRow[]
    }>(
      (acc, [date, move]) => {
        const open = acc.price
        const close = Math.max(12, roundCents(open + move.deltaTenths / 10))
        const low = Math.max(10, roundCents(Math.min(open, close) - move.lowWickTenths / 10))
        const high = roundCents(Math.max(open, close) + move.highWickTenths / 10)
        const volume = Math.max(
          4_000,
          Math.round(BASE_VOLUME + Math.abs(close - open) * 5_500 + move.volumeJitter),
        )
        return {
          price: close,
          rows: [
            ...acc.rows,
            {
              Date: date,
              Open: open,
              Close: close,
              Low: low,
              High: high,
              Volume: volume,
            },
          ],
        }
      },
      { price: INITIAL_PRICE, rows: [] },
    ).rows,
  view: {
    viewName: 'Price and trade volume',
    viewType: 'echarts',
    propBindings: {},
    formulas: {
      TradingDay: 'Date.format("YYYY-MM-DD")',
    },
    literalOptions: {
      echartsOption: PRICE_AND_VOLUME_OPTION,
    },
  },
})
