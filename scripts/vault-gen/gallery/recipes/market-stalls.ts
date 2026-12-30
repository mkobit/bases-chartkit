import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'
import { toRegionMap } from '../region-map'

const RECIPE_ID = 'market-stalls'
const REGION_FILE = 'quarters.geo.json'
const QUARTERS = [
  ['Hill Quarter', 'Mill Quarter', 'North Quay'],
  ['Garden Quarter', 'Old Quarter', 'East Quay'],
  ['Station Quarter', 'South Field', 'Harbor Quarter'],
] as const
const STALLS_PER_QUARTER = 3

const STALLS = QUARTERS.flatMap((names, row) =>
  names.flatMap((quarter, column) =>
    R.range(0, STALLS_PER_QUARTER).map(stall => ({
      quarter,
      x: column + 0.3 + 0.2 * stall,
      y: QUARTERS.length - row - 0.3 - 0.2 * ((stall * 2) % STALLS_PER_QUARTER),
      typical: 900 - 240 * Math.hypot(column - 1, row - 1) + 160 * stall,
    })),
  ),
)

const MAP_LAYOUT = {
  map: `gallery/${RECIPE_ID}/assets/${REGION_FILE}`,
  layoutCenter: ['50%', '45%'],
  layoutSize: '82%',
  aspectScale: 1,
}

// The notes are market stalls. The transform adds the sales of each quarter,
// so the map needs no notes for the quarters.
const OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    {
      id: 'quarters',
      fromDatasetId: 'bases',
      transform: {
        type: 'chartkit:aggregate',
        config: {
          groupBy: 'note.Quarter',
          columns: [{ name: 'Sales', value: 'note.Sales', method: 'sum' }],
        },
      },
    },
  ],
  tooltip: { trigger: 'item' },
  geo: { ...MAP_LAYOUT, itemStyle: { areaColor: '#d5d8dc', borderColor: '#6b7280' } },
  visualMap: [
    {
      type: 'continuous',
      seriesIndex: 0,
      min: 1200,
      max: 3600,
      orient: 'horizontal',
      left: 'center',
      bottom: 6,
      text: ['High sales', 'Low'],
      inRange: { color: ['#e3eef9', '#8dbbe4', '#2f6fae'] },
    },
    {
      type: 'continuous',
      show: false,
      seriesIndex: 1,
      dimension: 'note.Sales',
      min: 300,
      max: 1500,
      inRange: { symbolSize: [6, 26] },
    },
  ],
  series: [
    {
      type: 'map',
      name: 'Sales of the quarter',
      datasetId: 'quarters',
      geoIndex: 0,
      encode: { itemName: 'note.Quarter', value: 'Sales' },
    },
    {
      type: 'scatter',
      name: 'Sales of the stall',
      datasetId: 'bases',
      coordinateSystem: 'geo',
      itemStyle: { color: '#d9731f', opacity: 0.85, borderColor: '#ffffff' },
      encode: { lng: 'note.X', lat: 'note.Y', tooltip: 'note.Sales' },
    },
  ],
})

export const marketStalls = defineGalleryRecipe<readonly number[]>({
  id: RECIPE_ID,
  sourceIds: ['geo-choropleth-scatter'],
  categories: ['map', 'scatter'],
  description: 'Stalls as circles on a map, and a color for the total sales of each quarter.',
  notePrefix: 'Stall',
  assets: { [REGION_FILE]: toRegionMap(QUARTERS) },
  arbitrary: fc.array(fc.integer({ min: -180, max: 220 }), {
    minLength: STALLS.length,
    maxLength: STALLS.length,
  }),
  toRows: changes =>
    R.zip(STALLS, changes).map(([stall, change]) => ({
      Quarter: stall.quarter,
      X: Math.round(stall.x * 100) / 100,
      Y: Math.round(stall.y * 100) / 100,
      Sales: Math.round((stall.typical + change) / 10) * 10,
    })),
  view: {
    viewName: 'Market stalls',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
