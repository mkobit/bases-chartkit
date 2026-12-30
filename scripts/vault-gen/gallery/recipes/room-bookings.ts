import * as fc from 'fast-check'
import * as R from 'remeda'
import { toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const ROOMS = ['Atlas', 'Birch', 'Cedar', 'Delta', 'Ember']
const TEAMS = ['Design', 'Sales', 'Support', 'Research'] as const
const BOOKINGS = ROOMS.flatMap((room, row) => R.range(0, 4).map(slot => ({ room, row, slot })))

function toDateTime(hours: number): string {
  const minutes = Math.round((hours % 1) * 60)
  return `2026-09-14T${String(Math.floor(hours)).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`
}

const OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    ...TEAMS.map(team => ({
      id: toDatasetId(team),
      fromDatasetId: 'bases',
      transform: { type: 'filter', config: { 'dimension': 'note.Team', '=': team } },
    })),
  ],
  legend: { bottom: 4 },
  tooltip: { trigger: 'item' },
  grid: { top: 24, right: 30, bottom: 90, left: 90 },
  xAxis: {
    type: 'time',
    min: '2026-09-14T08:00:00',
    max: '2026-09-14T19:00:00',
    axisLabel: { formatter: '{HH}:{mm}' },
  },
  yAxis: { type: 'category', data: ROOMS, inverse: true, splitLine: { show: true } },
  dataZoom: [
    { type: 'slider', bottom: 38, height: 16, filterMode: 'weakFilter' },
    { type: 'inside', filterMode: 'weakFilter' },
  ],
  series: TEAMS.map(team => ({
    type: 'custom',
    name: team,
    datasetId: toDatasetId(team),
    renderItem: 'chartkit:rect',
    itemPayload: { bandWidth: 0.62, radius: 4 },
    clip: true,
    encode: {
      x: ['note.Start', 'note.End'],
      y: 'note.Room',
      text: 'note.Team',
      tooltip: ['note.Start', 'note.End'],
    },
  })),
})

export const roomBookings = defineGalleryRecipe<readonly number[]>({
  id: 'room-bookings',
  sourceIds: ['custom-profile', 'custom-gantt-flight'],
  categories: ['custom'],
  description: 'Bookings of each room on a time axis, with the name of the team in each block.',
  notePrefix: 'Booking',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: BOOKINGS.length,
    maxLength: BOOKINGS.length,
  }),
  toRows: changes =>
    R.zip(BOOKINGS, changes).map(([booking, change]) => {
      const start = 8 + booking.slot * 2.4 + (change > 0 ? 0.5 : 0)
      return {
        Room: booking.room,
        Team: TEAMS[(booking.slot * 2 + booking.row) % TEAMS.length] ?? TEAMS[0],
        Start: toDateTime(start),
        End: toDateTime(start + 1 + (Math.abs(change) % 3) * 0.5 - (change > 0 ? 0.25 : 0)),
      }
    }),
  view: {
    viewName: 'Room bookings',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
