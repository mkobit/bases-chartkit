import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-01-06')
const DAYS = R.range(0, 98)
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

// `jitter` moves the points sideways, so equal values do not cover each other.
const SLEEP_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  grid: { left: 60, right: 24, top: 40, bottom: 36 },
  xAxis: { type: 'category', data: WEEKDAYS, jitter: 64, jitterOverlap: false },
  yAxis: { type: 'value', name: 'Sleep (hours)', min: 4, max: 11 },
  series: [
    {
      type: 'scatter',
      name: 'Sleep',
      datasetId: 'bases',
      symbolSize: 11,
      itemStyle: { opacity: 0.6 },
      encode: { x: 'note.Weekday', y: 'note.Sleep', tooltip: ['note.Date', 'note.Sleep'] },
    },
  ],
})

export const sleepByWeekday = defineGalleryRecipe<readonly number[]>({
  id: 'sleep-by-weekday',
  sourceIds: ['scatter-jitter'],
  categories: ['scatter'],
  description: 'One point for each night, moved sideways so that equal values stay visible.',
  notePrefix: 'Sleep',
  arbitrary: fc.array(fc.integer({ min: -6, max: 6 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: changes =>
    R.zip(DAYS, changes).map(([day, change]) => ({
      Date: START_DAY.add({ days: day }),
      Weekday: WEEKDAYS[day % 7] ?? 'Mon',
      Sleep: (day % 7 >= 4 && day % 7 < 6 ? 8.25 : 7) + change / 4,
    })),
  view: {
    viewName: 'Sleep by weekday',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: SLEEP_OPTION },
  },
})
