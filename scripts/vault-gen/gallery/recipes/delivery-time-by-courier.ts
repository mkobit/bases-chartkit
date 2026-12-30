import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const COURIERS = [
  { name: 'Swift Parcel', base: 26, spread: 9 },
  { name: 'City Riders', base: 34, spread: 14 },
  { name: 'North Post', base: 47, spread: 12 },
  { name: 'Green Van', base: 41, spread: 20 },
  { name: 'Night Express', base: 58, spread: 16 },
] as const
const DELIVERIES = R.range(0, 14)

const DELIVERY_OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    {
      id: 'summary',
      fromDatasetId: 'bases',
      transform: [
        {
          type: 'chartkit:aggregate',
          config: {
            groupBy: 'note.Courier',
            columns: [
              { name: 'Minimum', value: 'note.Minutes', method: 'min' },
              { name: 'Q1', value: 'note.Minutes', method: 'Q1' },
              { name: 'Median', value: 'note.Minutes', method: 'median' },
              { name: 'Q3', value: 'note.Minutes', method: 'Q3' },
              { name: 'Maximum', value: 'note.Minutes', method: 'max' },
            ],
          },
        },
        { type: 'sort', config: { dimension: 'Median', order: 'desc' } },
      ],
    },
  ],
  legend: { bottom: 4 },
  tooltip: { trigger: 'item' },
  grid: { top: 30, right: 40, bottom: 80, left: 110 },
  xAxis: { type: 'value', name: 'Delivery time (min)', nameLocation: 'middle', nameGap: 28 },
  yAxis: { type: 'category' },
  series: [
    {
      type: 'boxplot',
      name: 'Summary',
      datasetId: 'summary',
      itemStyle: { color: 'transparent' },
      encode: { x: ['Minimum', 'Q1', 'Median', 'Q3', 'Maximum'], y: 'note.Courier' },
    },
    {
      type: 'scatter',
      name: 'Deliveries',
      datasetId: 'bases',
      symbolSize: 7,
      itemStyle: { opacity: 0.55 },
      encode: { x: 'note.Minutes', y: 'note.Courier' },
    },
  ],
})

export const deliveryTimeByCourier = defineGalleryRecipe<readonly number[]>({
  id: 'delivery-time-by-courier',
  sourceIds: ['data-transform-aggregate'],
  categories: ['boxplot'],
  description: 'Each delivery and the quartiles of each courier, in order of the median time.',
  notePrefix: 'Delivery',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: COURIERS.length * DELIVERIES.length,
    maxLength: COURIERS.length * DELIVERIES.length,
  }),
  toRows: changes =>
    changes.map((change, index) => {
      const courier = COURIERS[index % COURIERS.length] ?? COURIERS[0]
      return {
        Courier: courier.name,
        Minutes: Math.round(courier.base + (courier.spread * change) / 100),
      }
    }),
  view: {
    viewName: 'Delivery time by courier',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: DELIVERY_OPTION },
  },
})
