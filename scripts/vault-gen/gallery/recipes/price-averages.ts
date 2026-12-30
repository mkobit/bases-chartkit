import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const START_DATE = Temporal.PlainDate.from('2025-02-03')
const SESSION_COUNT = 60
const AVERAGES = [
  { days: 5, color: '#c98a12' },
  { days: 15, color: '#7a5bc9' },
] as const

const SESSION_DATES = R.pipe(
  R.range(0, 100),
  R.map(offset => START_DATE.add({ days: offset })),
  R.filter(date => date.dayOfWeek <= 5),
  R.take(SESSION_COUNT),
)

// A formula cannot read other notes, so each note holds its moving averages.
const PRICE_AVERAGES_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { top: 8, left: 56 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
  toolbox: { right: 72, feature: { brush: { type: ['lineX', 'clear'] } } },
  brush: { xAxisIndex: 'all', outOfBrush: { colorAlpha: 0.15 } },
  grid: { left: 64, right: 64, top: 64, bottom: 80 },
  xAxis: { type: 'category', axisLabel: { hideOverlap: true } },
  yAxis: { type: 'value', name: 'Price ($)', scale: true, boundaryGap: ['14%', '10%'] },
  dataZoom: [
    { type: 'inside', start: 20, end: 100 },
    { type: 'slider', start: 20, end: 100, bottom: 12, height: 22, showDetail: false },
  ],
  series: [
    {
      type: 'candlestick',
      name: 'Price',
      datasetId: 'bases',
      itemStyle: {
        color: '#0072b2',
        color0: '#d55e00',
        borderColor: '#0072b2',
        borderColor0: '#d55e00',
      },
      encode: {
        x: 'formula.Session',
        y: ['note.Open', 'note.Close', 'note.Low', 'note.High'],
        tooltip: ['note.Open', 'note.Close', 'note.Low', 'note.High'],
      },
      markPoint: {
        symbolSize: 46,
        label: { fontSize: 10 },
        data: [
          { type: 'max', name: 'Highest', valueDim: 'note.High' },
          {
            type: 'min',
            name: 'Lowest',
            valueDim: 'note.Low',
            symbolRotate: 180,
            label: { offset: [0, 8] },
          },
        ],
      },
    },
    ...AVERAGES.map(({ days, color }) => ({
      type: 'line',
      name: `${days}-day average`,
      datasetId: 'bases',
      smooth: true,
      showSymbol: false,
      itemStyle: { color },
      lineStyle: { width: 2 },
      encode: { x: 'formula.Session', y: `note.Average${days}`, tooltip: `note.Average${days}` },
    })),
  ],
})

const roundCents = (value: number): number => Math.round(value * 100) / 100

export const priceAverages = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'price-averages',
  sourceIds: ['candlestick-sh', 'candlestick-brush'],
  categories: ['candlestick'],
  description: 'Daily prices with two moving averages, the extreme prices, and a brush.',
  notePrefix: 'Price',
  arbitrary: fc.array(
    fc.tuple(
      fc.integer({ min: -32, max: 36 }),
      fc.integer({ min: 2, max: 16 }),
      fc.integer({ min: 2, max: 16 }),
    ),
    { minLength: SESSION_COUNT, maxLength: SESSION_COUNT },
  ),
  toRows: moves => {
    const closes = R.pipe(
      moves,
      R.mapWithFeedback((price, [delta = 0]) => roundCents(price + delta / 10), 48),
    )
    return R.zip(SESSION_DATES, moves).map(([date, [, below = 0, above = 0]], index) => {
      const open = closes[index - 1] ?? 48
      const close = closes[index] ?? open
      const average = (days: number): number =>
        roundCents(R.meanBy(closes.slice(Math.max(0, index - days + 1), index + 1), R.identity()))
      return {
        Date: date,
        Open: open,
        Close: close,
        Low: roundCents(Math.min(open, close) - below / 10),
        High: roundCents(Math.max(open, close) + above / 10),
        ...R.mapToObj(AVERAGES, ({ days }) => [`Average${days}`, average(days)]),
      }
    })
  },
  view: {
    viewName: 'Price averages',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Session: 'Date.format("YYYY-MM-DD")' },
    literalOptions: { echartsOption: PRICE_AVERAGES_OPTION },
  },
})
