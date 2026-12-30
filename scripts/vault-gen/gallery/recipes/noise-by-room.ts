import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const ROOMS = [
  { name: 'Library', base: 34 },
  { name: 'Office', base: 48 },
  { name: 'Kitchen', base: 61 },
  { name: 'Workshop', base: 74 },
  { name: 'Street side', base: 66 },
] as const
const HOURS = R.range(7, 20).map(hour => `${String(hour).padStart(2, '0')}:00`)

const NOISE_OPTION = {
  visualMap: {
    type: 'piecewise',
    orient: 'horizontal',
    left: 'center',
    pieces: [
      { lt: 40, label: 'Quiet (under 40)', color: '#dbe9f6' },
      { gte: 40, lt: 55, label: 'Moderate (40–54)', color: '#9ecae1' },
      { gte: 55, lt: 70, label: 'Loud (55–69)', color: '#f2a65a' },
      { gte: 70, label: 'Very loud (70 or more)', color: '#c8442c' },
    ],
  },
}

export const noiseByRoom = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'noise-by-room',
  sourceIds: ['heatmap-large-piecewise'],
  categories: ['heatmap'],
  description: 'Noise for each room and hour, in four named color bands.',
  notePrefix: 'Noise',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -8, max: 9 }), {
      minLength: HOURS.length,
      maxLength: HOURS.length,
    }),
    { minLength: ROOMS.length, maxLength: ROOMS.length },
  ),
  toRows: changes =>
    R.zip(ROOMS, changes).flatMap(([room, roomChanges]) =>
      HOURS.map((hour, index) => ({
        Hour: hour,
        Room: room.name,
        Noise: Math.round(
          room.base +
            9 * Math.sin((index / HOURS.length) * Math.PI) +
            (roomChanges[index] ?? 0) -
            4,
        ),
      })),
    ),
  view: {
    viewName: 'Noise by room',
    viewType: 'heatmap-chart',
    propBindings: {
      xAxisProp: 'note.Hour',
      yAxisProp: 'note.Room',
      valueProp: 'note.Noise',
    },
    literalOptions: { echartsOption: JSON.stringify(NOISE_OPTION, null, 2) },
  },
})
