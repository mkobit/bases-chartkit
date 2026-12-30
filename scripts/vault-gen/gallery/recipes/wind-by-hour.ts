import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const HOURS = R.range(0, 36)

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis' },
  grid: { top: 40, right: 30, bottom: 90, left: 56 },
  xAxis: { type: 'time' },
  yAxis: { type: 'value', name: 'Wind (km/h)', min: 0 },
  visualMap: {
    type: 'piecewise',
    dimension: 'note.Speed',
    seriesIndex: 1,
    orient: 'horizontal',
    left: 'center',
    bottom: 10,
    pieces: [
      { max: 15, label: 'Light (< 15)', color: '#4aa3a2' },
      { min: 15, max: 25, label: 'Moderate (15–25)', color: '#d99a2b' },
      { min: 25, label: 'Strong (> 25)', color: '#c8453b' },
    ],
  },
  series: [
    {
      type: 'line',
      name: 'Speed',
      datasetId: 'bases',
      showSymbol: false,
      smooth: true,
      lineStyle: { color: '#8f8f8f', type: 'dashed', width: 1 },
      itemStyle: { color: '#8f8f8f' },
      encode: { x: 'note.Time', y: 'note.Speed' },
    },
    {
      type: 'custom',
      name: 'Direction',
      datasetId: 'bases',
      renderItem: 'chartkit:arrow',
      itemPayload: { size: 24 },
      encode: {
        x: 'note.Time',
        y: 'note.Speed',
        angle: 'formula.Arrow',
        tooltip: 'note.Direction',
      },
      z: 3,
    },
  ],
})

export const windByHour = defineGalleryRecipe<readonly number[]>({
  id: 'wind-by-hour',
  sourceIds: ['custom-wind', 'wind-barb'],
  categories: ['custom', 'line'],
  description:
    'The wind speed as a line, with an arrow for the direction of the wind at each hour.',
  notePrefix: 'Wind',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: HOURS.length,
    maxLength: HOURS.length,
  }),
  toRows: changes =>
    R.zip(HOURS, changes).map(([hour, change]) => {
      const day = 5 + Math.floor((hour * 2) / 24)
      return {
        Time: `2026-10-${String(day).padStart(2, '0')}T${String((hour * 2) % 24).padStart(2, '0')}:00:00`,
        Speed: Math.round((21 + 12 * Math.sin(hour / 5) + change / 25) * 10) / 10,
        Direction: Math.round((200 + 90 * Math.sin(hour / 9) + change / 6 + 360) % 360),
      }
    }),
  view: {
    viewName: 'Wind by hour',
    viewType: 'echarts',
    propBindings: {},
    // The note has the direction that the wind comes from, and the arrow shows where it goes.
    formulas: { Arrow: 'Direction + 180' },
    literalOptions: { echartsOption: OPTION },
  },
})
