import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 13).map(month => `2025-${String(month).padStart(2, '0')}`)
const CHANNELS = [
  { name: 'Search', start: 5200, growth: 1.32 },
  { name: 'Newsletter', start: 310, growth: 1.21 },
  { name: 'Podcast', start: 14, growth: 1.58 },
] as const

const LOG_OPTION = {
  grid: { left: 96, right: 28 },
  yAxis: { type: 'log', min: 10, minorSplitLine: { show: true } },
}

export const visitorsByChannel = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'visitors-by-channel',
  sourceIds: ['line-log'],
  categories: ['line'],
  description: 'Monthly visitors from three channels on a logarithmic axis.',
  notePrefix: 'Channel',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -14, max: 16 }), {
      minLength: CHANNELS.length,
      maxLength: CHANNELS.length,
    }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: changes =>
    R.zip(MONTHS, changes).flatMap(([month, monthChanges], monthIndex) =>
      CHANNELS.map((channel, index) => ({
        Month: month,
        Channel: channel.name,
        Visitors: Math.round(
          channel.start * channel.growth ** monthIndex * (1 + (monthChanges[index] ?? 0) / 100),
        ),
      })),
    ),
  view: {
    viewName: 'Visitors by channel',
    viewType: 'line-chart',
    propBindings: {
      xAxisProp: 'note.Month',
      yAxisProp: 'note.Visitors',
      seriesProp: 'note.Channel',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Month',
      yAxisLabel: 'Visitors',
      echartsOption: JSON.stringify(LOG_OPTION, null, 2),
    },
  },
})
