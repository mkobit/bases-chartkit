import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const PLANTS = [
  'Garden/Beds/North/Beans',
  'Garden/Beds/North/Peas',
  'Garden/Beds/North/Spinach',
  'Garden/Beds/South/Tomatoes',
  'Garden/Beds/South/Peppers',
  'Garden/Beds/South/Basil',
  'Garden/Greenhouse/Shelves/Seedlings',
  'Garden/Greenhouse/Shelves/Orchids',
  'Garden/Greenhouse/Floor/Lemon tree',
  'Garden/Greenhouse/Floor/Fig tree',
  'Garden/Orchard/Old trees/Apple',
  'Garden/Orchard/Old trees/Pear',
  'Garden/Orchard/New trees/Plum',
  'Garden/Orchard/New trees/Cherry',
] as const

const POLYLINE_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    edgeShape: 'polyline',
    edgeForkPosition: '63%',
    symbolSize: 9,
    // The names go above the lines. The names of the leaves stay on the right.
    label: { position: 'top', align: 'center', verticalAlign: 'bottom' },
    lineStyle: { width: 2 },
    emphasis: { focus: 'descendant' },
  },
}

export const gardenPlan = defineGalleryRecipe<readonly number[]>({
  id: 'garden-plan',
  sourceIds: ['tree-polyline'],
  categories: ['tree'],
  description: 'A garden plan as a tree, with straight connectors that have right angles.',
  notePrefix: 'Plant',
  arbitrary: fc.array(fc.integer({ min: 1, max: 12 }), {
    minLength: PLANTS.length,
    maxLength: PLANTS.length,
  }),
  toRows: counts => R.zip(PLANTS, counts).map(([path, count]) => ({ Path: path, Plants: count })),
  view: {
    viewName: 'Garden plan',
    viewType: 'tree-chart',
    propBindings: { xAxisProp: 'note.Path', valueProp: 'note.Plants' },
    literalOptions: { echartsOption: JSON.stringify(POLYLINE_OPTION, null, 2) },
  },
})
