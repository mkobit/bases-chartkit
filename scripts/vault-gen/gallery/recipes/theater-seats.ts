import * as fc from 'fast-check'
import * as R from 'remeda'
import { toFloorPlan } from '../floor-plan'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const RECIPE_ID = 'theater-seats'
const PLAN_FILE = 'seats.svg'
const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
const SEATS_PER_ROW = 14

const SEATS = ROW_LETTERS.flatMap((letter, row) =>
  R.range(0, SEATS_PER_ROW).map(column => ({
    name: `${letter}${column + 1}`,
    row,
    distanceFromMiddle: Math.abs(column - (SEATS_PER_ROW - 1) / 2),
    // An aisle goes through the middle of the rows.
    x: 40 + column * 38 + (column >= SEATS_PER_ROW / 2 ? 36 : 0),
    y: 96 + row * 42,
    width: 30,
    height: 30,
    radius: 6,
  })),
)

const SEAT_PLAN = toFloorPlan(
  { width: 650, height: 400 },
  SEATS,
  '<path d="M120 60 Q325 10 530 60" fill="none" stroke="#6b7280" stroke-width="6"/>',
)

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item', formatter: 'Seat {b}<br/>{c} dollars' },
  visualMap: {
    type: 'piecewise',
    orient: 'horizontal',
    left: 'center',
    bottom: 6,
    pieces: [
      { value: 0, label: 'Sold', color: '#8b9097' },
      { gt: 0, lt: 40, label: 'Less than $40', color: '#7fb3e0' },
      { gte: 40, lt: 60, label: '$40 to $59', color: '#3a7fc1' },
      { gte: 60, label: '$60 or more', color: '#174a80' },
    ],
  },
  series: [
    {
      type: 'map',
      name: 'Seats',
      map: `gallery/${RECIPE_ID}/assets/${PLAN_FILE}`,
      datasetId: 'bases',
      layoutCenter: ['50%', '45%'],
      layoutSize: '130%',
      selectedMode: false,
      encode: { itemName: 'note.Seat', value: 'note.Price' },
    },
  ],
})

export const theaterSeats = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['geo-seatmap-flight'],
  categories: ['map'],
  description: 'A seat plan from an SVG file, with the price of each seat and the sold seats.',
  notePrefix: 'Seat',
  assets: { [PLAN_FILE]: SEAT_PLAN },
  arbitrary: fc.array(fc.integer({ min: 0, max: 99 }), {
    minLength: SEATS.length,
    maxLength: SEATS.length,
  }),
  toRows: chances =>
    R.zip(SEATS, chances).map(([seat, chance]) => ({
      Seat: seat.name,
      // A sold seat has a price of zero. Seats near the middle sell first.
      Price:
        chance > 60 + 6 * seat.distanceFromMiddle
          ? 0
          : Math.round((74 - seat.row * 6 - seat.distanceFromMiddle * 2) / 5) * 5,
    })),
  view: {
    viewName: 'Theater seats',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
