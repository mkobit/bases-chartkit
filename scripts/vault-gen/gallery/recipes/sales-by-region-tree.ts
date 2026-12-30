import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const CITIES = [
  { name: 'Oslo', base: 41 },
  { name: 'Malmö', base: 33 },
  { name: 'Lyon', base: 52 },
  { name: 'Nice', base: 27 },
  { name: 'Porto', base: 38 },
] as const
const PRODUCTS = ['Bread', 'Cheese', 'Coffee', 'Tea'] as const

// The column headers are a tree: region, country, and city.
const HEADER_TREE_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  matrix: {
    left: 24,
    right: 24,
    top: 24,
    bottom: 80,
    x: {
      data: [
        {
          value: 'North',
          children: [
            { value: 'Norway', children: ['Oslo'] },
            { value: 'Sweden', children: ['Malmö'] },
          ],
        },
        {
          value: 'South',
          children: [
            { value: 'France', children: ['Lyon', 'Nice'] },
            { value: 'Portugal', children: ['Porto'] },
          ],
        },
      ],
    },
    y: { data: PRODUCTS },
  },
  visualMap: {
    type: 'continuous',
    dimension: 'note.Sales',
    min: 0,
    max: 90,
    orient: 'horizontal',
    left: 'center',
    bottom: 12,
    calculable: true,
    inRange: { color: ['#e3eef8', '#7fb0da', '#2a6aa5'] },
  },
  series: [
    {
      type: 'heatmap',
      name: 'Sales',
      datasetId: 'bases',
      coordinateSystem: 'matrix',
      label: {
        show: true,
        formatter: '{@note.Sales}',
        color: '#182437',
        backgroundColor: '#ffffff',
        borderRadius: 3,
        padding: [2, 5],
      },
      encode: {
        x: 'note.City',
        y: 'note.Product',
        value: 'note.Sales',
        tooltip: ['note.City', 'note.Product', 'note.Sales'],
      },
    },
  ],
})

export const salesByRegionTree = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'sales-by-region-tree',
  sourceIds: ['matrix-simple'],
  categories: ['matrix', 'heatmap'],
  description: 'Product sales for each city, with region and country headers above the cities.',
  notePrefix: 'Sale',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -20, max: 34 }), {
      minLength: PRODUCTS.length,
      maxLength: PRODUCTS.length,
    }),
    { minLength: CITIES.length, maxLength: CITIES.length },
  ),
  toRows: changes =>
    R.zip(CITIES, changes).flatMap(([city, cityChanges]) =>
      PRODUCTS.map((product, index) => ({
        City: city.name,
        Product: product,
        Sales: Math.max(3, city.base + (cityChanges[index] ?? 0)),
      })),
    ),
  view: {
    viewName: 'Sales by region tree',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: HEADER_TREE_OPTION },
  },
})
