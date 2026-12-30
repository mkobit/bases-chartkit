import * as fc from 'fast-check'
import * as R from 'remeda'
import { ROOM_PLAN, ROOMS } from '../floor-plan'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const RECIPE_ID = 'air-quality-sensors'
const PLAN_FILE = 'floor-plan.svg'
const SENSORS = ROOMS.map((room, index) => ({
  room: room.name,
  x: room.x + Math.round(room.width * (index % 2 === 0 ? 0.4 : 0.6)),
  y: room.y + Math.round(room.height * (index % 3 === 0 ? 0.4 : 0.6)),
}))

// The unit of the axes is one pixel of the SVG file.
const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  geo: {
    map: `gallery/${RECIPE_ID}/assets/${PLAN_FILE}`,
    layoutCenter: ['50%', '45%'],
    layoutSize: '125%',
    silent: true,
  },
  visualMap: {
    type: 'piecewise',
    dimension: 'note.CO2',
    orient: 'horizontal',
    left: 'center',
    bottom: 6,
    pieces: [
      { lt: 800, label: 'Good (< 800 ppm)', color: '#2f8a52' },
      { gte: 800, lte: 1200, label: 'Medium', color: '#d99a2b' },
      { gt: 1200, label: 'Open a window (> 1200 ppm)', color: '#c8453b' },
    ],
  },
  series: [
    {
      type: 'effectScatter',
      name: 'CO2',
      datasetId: 'bases',
      coordinateSystem: 'geo',
      symbolSize: 18,
      rippleEffect: { scale: 2.6 },
      encode: { lng: 'note.X', lat: 'note.Y', tooltip: 'note.CO2', itemName: 'note.Room' },
      label: {
        show: true,
        position: 'bottom',
        formatter: '{@note.CO2}',
        color: '#1f2933',
        textBorderColor: '#ffffff',
        textBorderWidth: 3,
      },
    },
  ],
})

export const airQualitySensors = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['geo-svg-scatter-simple'],
  categories: ['scatter', 'map'],
  description: 'Sensors at their position on an SVG floor plan, with a color for the air quality.',
  notePrefix: 'Sensor',
  assets: { [PLAN_FILE]: ROOM_PLAN },
  arbitrary: fc.array(fc.integer({ min: -90, max: 90 }), {
    minLength: SENSORS.length,
    maxLength: SENSORS.length,
  }),
  toRows: changes =>
    R.zip(SENSORS, changes).map(([sensor, change], index) => ({
      Room: sensor.room,
      X: sensor.x,
      Y: sensor.y,
      CO2: 620 + ((index * 5) % 8) * 105 + change,
    })),
  view: {
    viewName: 'Air quality sensors',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
