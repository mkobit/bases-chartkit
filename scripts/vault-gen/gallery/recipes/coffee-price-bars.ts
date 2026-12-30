import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const DAYS = R.range(0, 45)

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
  grid: { top: 40, right: 30, bottom: 80, left: 60 },
  xAxis: { type: 'time', axisLabel: { hideOverlap: true } },
  yAxis: { type: 'value', name: 'Price (cents)', scale: true },
  dataZoom: [{ type: 'slider', bottom: 14, height: 22 }, { type: 'inside' }],
  series: [
    {
      type: 'custom',
      name: 'Price',
      datasetId: 'bases',
      renderItem: 'chartkit:ohlc',
      itemPayload: { tickWidth: 6, upColor: '#2f9e5b', downColor: '#d0453e' },
      encode: {
        x: 'note.Date',
        y: ['note.Open', 'note.Close', 'note.Low', 'note.High'],
        tooltip: ['note.Open', 'note.High', 'note.Low', 'note.Close'],
      },
    },
  ],
})

export const coffeePriceBars = defineGalleryRecipe<readonly number[]>({
  id: 'coffee-price-bars',
  sourceIds: ['custom-ohlc'],
  categories: ['custom', 'candlestick'],
  description:
    'Price bars with a tick on the left for the open price and on the right for the close price.',
  notePrefix: 'Coffee price',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: changes =>
    DAYS.map(day => {
      const toClose = (index: number): number =>
        182 + 9 * Math.sin(index / 5) + index * 0.35 + (changes[index] ?? 0) / 45
      const open = toClose(day - 1)
      const close = toClose(day)
      const toPrice = (value: number): number => Math.round(value * 10) / 10
      return {
        Date: `2026-${day < 31 ? '03' : '04'}-${String(day < 31 ? day + 1 : day - 30).padStart(2, '0')}`,
        Open: toPrice(open),
        Close: toPrice(close),
        Low: toPrice(Math.min(open, close) - 0.8 - (day % 4) * 0.5),
        High: toPrice(Math.max(open, close) + 0.7 + (day % 3) * 0.6),
      }
    }),
  view: {
    viewName: 'Coffee price bars',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
