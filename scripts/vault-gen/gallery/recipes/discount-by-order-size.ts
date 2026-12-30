import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const BANDS = [
  { from: 0, to: 20, discount: 2 },
  { from: 20, to: 50, discount: 6 },
  { from: 50, to: 100, discount: 10 },
  { from: 100, to: 160, discount: 15 },
  { from: 160, to: 250, discount: 20 },
] as const

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  grid: { top: 40, right: 40, bottom: 60, left: 60 },
  xAxis: {
    type: 'value',
    name: 'Order size (units)',
    nameLocation: 'middle',
    nameGap: 30,
    max: 250,
  },
  yAxis: { type: 'value', name: 'Discount (%)' },
  visualMap: {
    show: false,
    dimension: 'note.Discount',
    min: 0,
    max: 22,
    inRange: { color: ['#a8c5e8', '#1f5fa8'] },
  },
  series: [
    {
      type: 'custom',
      name: 'Discount',
      datasetId: 'bases',
      renderItem: 'chartkit:rect',
      itemPayload: { radius: 0 },
      encode: {
        x: ['note.From', 'note.To'],
        y: 'note.Discount',
        text: 'note.Band',
        tooltip: 'note.Discount',
        itemName: 'note.Band',
      },
    },
  ],
})

export const discountByOrderSize = defineGalleryRecipe<readonly number[]>({
  id: 'discount-by-order-size',
  sourceIds: ['custom-profit'],
  categories: ['custom'],
  description:
    'Each bar covers a range of order sizes, so the width and the height have a meaning.',
  notePrefix: 'Order size',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: BANDS.length,
    maxLength: BANDS.length,
  }),
  toRows: changes =>
    R.zip(BANDS, changes).map(([band, change]) => ({
      Band: `${band.from}–${band.to}`,
      From: band.from,
      To: band.to,
      Discount: Math.round((band.discount + change / 120) * 10) / 10,
    })),
  view: {
    viewName: 'Discount by order size',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
