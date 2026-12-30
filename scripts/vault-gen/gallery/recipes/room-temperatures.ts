import * as fc from 'fast-check'
import * as R from 'remeda'
import { ROOM_PLAN, ROOMS } from '../floor-plan'
import { defineGalleryRecipe } from '../recipe'

const RECIPE_ID = 'room-temperatures'
const PLAN_FILE = 'floor-plan.svg'
const TYPICAL_TEMPERATURES = [22.4, 21.6, 20.8, 23.1, 18.2, 18.9, 17.4, 19.5]

// The entry has no `type`, so it changes the generated map and keeps its data.
const PLAN_OPTION = {
  series: [
    {
      layoutCenter: ['50%', '45%'],
      layoutSize: '125%',
      label: { show: true, color: '#1f2933', textBorderColor: '#ffffff', textBorderWidth: 2 },
    },
  ],
}

export const roomTemperatures = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['geo-svg-map', 'geo-beef-cuts'],
  categories: ['map'],
  description: 'An SVG floor plan from the vault, with a color for the temperature of each room.',
  notePrefix: 'Room',
  assets: { [PLAN_FILE]: ROOM_PLAN },
  arbitrary: fc.array(fc.integer({ min: -9, max: 9 }), {
    minLength: ROOMS.length,
    maxLength: ROOMS.length,
  }),
  toRows: changes =>
    R.zip(R.zip(ROOMS, TYPICAL_TEMPERATURES), changes).map(([[room, typical], change]) => ({
      Room: room.name,
      Temperature: Math.round((typical + change / 10) * 10) / 10,
    })),
  view: {
    viewName: 'Room temperatures',
    viewType: 'map-chart',
    propBindings: { regionProp: 'note.Room', valueProp: 'note.Temperature' },
    literalOptions: {
      mapFile: `gallery/${RECIPE_ID}/assets/${PLAN_FILE}`,
      visualMapColor: '#8fb8de,#f3e9c6,#e58a5b',
      echartsOption: JSON.stringify(PLAN_OPTION, null, 2),
    },
  },
})
