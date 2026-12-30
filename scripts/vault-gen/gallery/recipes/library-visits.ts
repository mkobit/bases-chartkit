import * as fc from 'fast-check'
import * as R from 'remeda'
import { deriveSubSeed } from '../../seed'
import { defineGalleryRecipe } from '../recipe'

type Point = readonly [x: number, y: number]

const RECIPE_ID = 'library-visits'
const REGION_FILE = 'districts.geo.json'

// An invented city. Rows go from north to south, and columns from west to east.
const DISTRICT_GRID: readonly (readonly string[])[] = [
  ['Fern Hill', 'Quarry Ridge', 'Northgate', 'Mill Creek', 'Lantern Point'],
  ['Westbrook', 'Orchard Park', 'College Row', 'Old Town', 'Harborside'],
  ['Cedar Flats', 'Market Square', 'Civic Center', 'Riverbend', 'Eastbank'],
  ['Juniper Vale', 'Southfield', 'Garden District', 'Foundry Yards', 'Saltmarsh'],
]

// This district is on the map but has no note.
const DISTRICT_WITHOUT_NOTE = 'Quarry Ridge'

interface DistrictVisits {
  readonly name: string
  readonly typical: number
}

// Districts near the center of the city have the most visits.
const DISTRICTS_WITH_NOTES: readonly DistrictVisits[] = [
  ...DISTRICT_GRID.flatMap((names, row) =>
    names.map((name, column) => ({
      name,
      typical: 4600 - Math.round(1300 * Math.hypot(column - 2, row - 1.6)),
    })),
  ).filter(district => district.name !== DISTRICT_WITHOUT_NOTE),
  // This note has visits, but its district is not on the map.
  { name: 'Mobile library', typical: 1500 },
]

// The shapes do not use the sampled data, so each seed gives the same map.
function jitter(key: string, size: number): number {
  return ((deriveSubSeed(1, key) % 2001) / 1000 - 1) * size
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

function corner(column: number, row: number): Point {
  return [
    round(column + jitter(`corner-x:${column},${row}`, 0.22)),
    round(DISTRICT_GRID.length - row + jitter(`corner-y:${column},${row}`, 0.2)),
  ]
}

// Bends the line between two corners. Districts on both sides of a border call
// this with the corners in the same order, so they share the same points.
function border(from: Point, to: Point): readonly Point[] {
  const key = `${from.join(',')}:${to.join(',')}`
  const bends = R.range(1, 5).map((step): Point => {
    const ratio = step / 5
    return [
      round(from[0] + (to[0] - from[0]) * ratio + jitter(`x:${key}:${step}`, 0.05)),
      round(from[1] + (to[1] - from[1]) * ratio + jitter(`y:${key}:${step}`, 0.05)),
    ]
  })
  return [from, ...bends, to]
}

// A closed ring in the counterclockwise order that GeoJSON uses.
function districtRing(column: number, row: number): readonly Point[] {
  const northWest = corner(column, row)
  const northEast = corner(column + 1, row)
  const southWest = corner(column, row + 1)
  const southEast = corner(column + 1, row + 1)
  return [
    ...border(southWest, southEast).slice(0, -1),
    ...border(northEast, southEast).toReversed().slice(0, -1),
    ...border(northWest, northEast).toReversed().slice(0, -1),
    ...border(northWest, southWest),
  ]
}

const districtMap = {
  type: 'FeatureCollection',
  features: DISTRICT_GRID.flatMap((names, row) =>
    names.map((name, column) => ({
      type: 'Feature',
      properties: { name },
      geometry: { type: 'Polygon', coordinates: [districtRing(column, row)] },
    })),
  ),
}

// The series entry has no type, so it changes the generated map and keeps its data.
const mapStyleOption = {
  series: [
    {
      aspectScale: 1,
      layoutCenter: ['50%', '47%'],
      layoutSize: '75%',
      // The color scale replaces this fill for each district that has a note. The
      // default fill is almost white, which looks like the low end of the scale.
      itemStyle: { areaColor: '#999999', borderColor: '#6b7280' },
    },
  ],
}

export const libraryVisits = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['map-usa'],
  categories: ['map'],
  description:
    'Library visits by district on a local region file, with one district that has no note.',
  notePrefix: 'District',
  assets: { [REGION_FILE]: `${JSON.stringify(districtMap)}\n` },
  arbitrary: fc.array(fc.integer({ min: -45, max: 45 }), {
    minLength: DISTRICTS_WITH_NOTES.length,
    maxLength: DISTRICTS_WITH_NOTES.length,
  }),
  toRows: changes =>
    R.zip(DISTRICTS_WITH_NOTES, changes).map(([district, change]) => ({
      District: district.name,
      Visits: district.typical + change * 10,
    })),
  view: {
    viewName: 'Library visits by district',
    viewType: 'map-chart',
    propBindings: {
      regionProp: 'note.District',
      valueProp: 'note.Visits',
    },
    literalOptions: {
      mapFile: `gallery/${RECIPE_ID}/assets/${REGION_FILE}`,
      visualMapColor: '#deebf7,#9ecae1,#4292c6,#08519c',
      valueFormat: 'compact',
      description: 'Gray districts have no visit data',
      echartsOption: JSON.stringify(mapStyleOption, null, 2),
    },
  },
})
