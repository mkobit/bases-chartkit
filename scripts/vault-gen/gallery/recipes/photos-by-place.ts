import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const PLACES = [
  { path: 'Europe/Portugal/Lisbon', base: 212 },
  { path: 'Europe/Portugal/Porto', base: 148 },
  { path: 'Europe/Norway/Bergen', base: 176 },
  { path: 'Europe/Norway/Tromsø', base: 94 },
  { path: 'Europe/Italy/Bologna', base: 121 },
  { path: 'Asia/Japan/Kyoto', base: 264 },
  { path: 'Asia/Japan/Sapporo', base: 118 },
  { path: 'Asia/Vietnam/Hoi An', base: 157 },
  { path: 'Asia/Vietnam/Hanoi', base: 109 },
  { path: 'Americas/Canada/Banff', base: 188 },
  { path: 'Americas/Canada/Halifax', base: 72 },
  { path: 'Americas/Chile/Valparaíso', base: 134 },
  { path: 'Americas/Peru/Cusco', base: 169 },
] as const

const DRILL_DOWN_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    // The chart shows two levels. A click on a place shows the next level.
    leafDepth: 2,
    drillDownIcon: '▶',
    levels: [
      { itemStyle: { borderWidth: 4, gapWidth: 4 } },
      { itemStyle: { borderWidth: 2, gapWidth: 2 } },
      { itemStyle: { gapWidth: 1 } },
    ],
  },
}

export const photosByPlace = defineGalleryRecipe<readonly number[]>({
  id: 'photos-by-place',
  sourceIds: ['treemap-drill-down'],
  categories: ['treemap'],
  description: 'Photos for each continent and country. Click a country to show its cities.',
  notePrefix: 'Photo',
  arbitrary: fc.array(fc.integer({ min: -20, max: 24 }), {
    minLength: PLACES.length,
    maxLength: PLACES.length,
  }),
  toRows: changes =>
    R.zip(PLACES, changes).map(([place, change]) => ({
      Path: place.path,
      Photos: place.base + change,
    })),
  view: {
    viewName: 'Photos by place',
    viewType: 'treemap-chart',
    propBindings: { xAxisProp: 'note.Path', valueProp: 'note.Photos' },
    literalOptions: { echartsOption: JSON.stringify(DRILL_DOWN_OPTION, null, 2) },
  },
})
