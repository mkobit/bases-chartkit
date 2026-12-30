import * as fc from 'fast-check'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'
import { toRegionMap } from '../region-map'

const RECIPE_ID = 'energy-sources-by-island'
const REGION_FILE = 'islands.geo.json'
const ISLANDS = [
  ['Norrey', 'Falk'],
  ['Sundholm', 'Arden'],
] as const
const PLACES = ISLANDS.flatMap((names, row) =>
  names.map((name, column) => ({
    name,
    center: [column + 0.5, ISLANDS.length - row - 0.5],
    radius: 58 - 8 * ((row * 2 + column) % 3),
  })),
)
const SOURCES = [
  { name: 'Wind', share: 42, color: '#3a87c8' },
  { name: 'Solar', share: 24, color: '#e0a526' },
  { name: 'Hydro', share: 20, color: '#2c9c8f' },
  { name: 'Other', share: 14, color: '#8b7aa8' },
] as const

const OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Island',
    PLACES.map(place => place.name),
  ),
  color: SOURCES.map(source => source.color),
  legend: { bottom: 6, data: SOURCES.map(source => source.name) },
  tooltip: { trigger: 'item' },
  geo: {
    map: `gallery/${RECIPE_ID}/assets/${REGION_FILE}`,
    layoutCenter: ['50%', '45%'],
    layoutSize: '82%',
    aspectScale: 1,
    silent: true,
    itemStyle: { areaColor: 'rgba(128, 128, 128, 0.18)', borderColor: '#8b9097' },
  },
  series: PLACES.map(place => ({
    type: 'pie',
    name: place.name,
    datasetId: toDatasetId(place.name),
    coordinateSystem: 'geo',
    center: place.center,
    radius: place.radius,
    label: { show: false },
    encode: { itemName: 'note.Source', value: 'note.Output' },
  })),
})

export const energySourcesByIsland = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['map-iceland-pie'],
  categories: ['map', 'pie'],
  description: 'A pie chart at the position of each island on a region map.',
  notePrefix: 'Energy',
  assets: { [REGION_FILE]: toRegionMap(ISLANDS) },
  arbitrary: fc.array(fc.integer({ min: -9, max: 12 }), {
    minLength: PLACES.length * SOURCES.length,
    maxLength: PLACES.length * SOURCES.length,
  }),
  toRows: changes =>
    PLACES.flatMap((place, island) =>
      SOURCES.map((source, index) => ({
        Island: place.name,
        Source: source.name,
        Output: source.share + (changes[island * SOURCES.length + index] ?? 0),
      })),
    ),
  view: {
    viewName: 'Energy sources by island',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
