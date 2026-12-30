import * as fc from 'fast-check'
import { defineGalleryRecipe } from '../recipe'

const READING_START = Temporal.PlainDate.from('2025-03-01')
const READING_DAYS = 45

const touchZoomOption = {
  tooltip: { triggerOn: 'none' },
  grid: { bottom: 110 },
  xAxis: {
    type: 'time',
    axisPointer: {
      value: '2025-03-20',
      snap: true,
      // The default label adds 00:00:00 to a date. The tooltip shows the date.
      label: { show: false },
      handle: { show: true, margin: 40, size: 32 },
    },
  },
  dataZoom: [
    { type: 'inside', throttle: 50 },
    // The date labels beside the slider are cut off at the canvas edge.
    { type: 'slider', bottom: 10, height: 20, showDetail: false },
  ],
}

export const dailyReading = defineGalleryRecipe<readonly number[]>({
  id: 'daily-reading',
  sourceIds: ['line-tooltip-touch'],
  categories: ['line', 'dataZoom'],
  description: 'Daily reading time with a touch handle for the tooltip and a zoomable time axis.',
  notePrefix: 'Reading',
  arbitrary: fc.array(fc.integer({ min: -12, max: 14 }), {
    minLength: READING_DAYS,
    maxLength: READING_DAYS,
  }),
  toRows: changes =>
    changes.map((change, index) => {
      const date = READING_START.add({ days: index })
      const weekend = date.dayOfWeek >= 6 ? 22 : 0
      return {
        Date: date,
        Minutes: Math.max(0, Math.round(34 + weekend + 9 * Math.sin(index / 6) + change)),
      }
    }),
  view: {
    viewName: 'Daily reading time',
    viewType: 'line-chart',
    propBindings: {
      xAxisProp: 'note.Date',
      yAxisProp: 'note.Minutes',
    },
    literalOptions: {
      echartsOption: JSON.stringify(touchZoomOption, null, 2),
    },
  },
})
