import * as fc from 'fast-check'
import { defineGalleryRecipe } from '../recipe'

const DAYS = [
  '2025-06-02',
  '2025-06-03',
  '2025-06-04',
  '2025-06-05',
  '2025-06-06',
  '2025-06-07',
  '2025-06-08',
  '2025-06-09',
  '2025-06-10',
  '2025-06-11',
  '2025-06-12',
  '2025-06-13',
  '2025-06-14',
  '2025-06-15',
]

const LIMITS_OPTION = {
  tooltip: { trigger: 'axis' },
  grid: { top: 64, bottom: 96, right: 36, left: 75 },
  xAxis: { nameLocation: 'middle', nameGap: 74 },
  yAxis: { axisLabel: { formatter: '{value} °C' }, scale: true, boundaryGap: ['15%', '25%'] },
  series: [
    {
      name: 'Temperature (°C)',
      markPoint: {
        itemStyle: { color: '#226ca7' },
        data: [
          { type: 'min', name: 'Minimum' },
          { type: 'max', name: 'Maximum' },
        ],
      },
      markLine: {
        symbol: 'none',
        label: {
          position: 'insideEndTop',
          color: '#ffffff',
          backgroundColor: '#424c5e',
          padding: 4,
        },
        data: [
          {
            yAxis: 21,
            name: 'Comfort threshold',
            label: { formatter: 'Comfort threshold: 21 °C' },
          },
        ],
      },
    },
  ],
}

export const roomTemperatureLimits = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'room-temperature-limits',
  sourceIds: ['line-marker'],
  categories: ['line'],
  description: 'Daily indoor temperatures with labeled minimum, maximum, and comfort threshold.',
  notePrefix: 'Room',
  arbitrary: fc.array(fc.array(fc.integer({ min: -2, max: 2 }), { minLength: 1, maxLength: 1 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: changes =>
    changes.map(([change], index) => ({
      Day: DAYS[index] ?? '',
      Temperature: Math.round(20 + 3 * Math.sin(index / 2) + (change ?? 0)),
    })),
  view: {
    viewName: 'Room temperature limits',
    viewType: 'line-chart',
    propBindings: {
      xAxisProp: 'note.Day',
      yAxisProp: 'note.Temperature',
    },
    literalOptions: {
      xAxisLabel: 'Day',
      yAxisLabel: 'Temperature (°C)',
      echartsOption: JSON.stringify(LIMITS_OPTION, null, 2),
    },
  },
})
