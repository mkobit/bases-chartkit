import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const LIBRARIES = [
  { name: 'Notes', base: 46 },
  { name: 'E-books', base: 212 },
  { name: 'Music', base: 164 },
  { name: 'Podcasts', base: 98 },
  { name: 'Recipes', base: 31 },
  { name: 'Photos', base: 2140 },
  { name: 'Maps', base: 74 },
  { name: 'Video', base: 9320 },
  { name: 'Scans', base: 127 },
  { name: 'Audio books', base: 188 },
] as const

const BREAKS_OPTION = {
  grid: { left: 84, right: 28 },
  yAxis: {
    // The axis removes two empty ranges, so the small libraries stay visible.
    breaks: [
      { start: 260, end: 2000, gap: '4%' },
      { start: 2300, end: 9200, gap: '4%' },
    ],
    breakArea: { zigzagAmplitude: 4 },
    max: 9500,
  },
}

export const storageByLibrary = defineGalleryRecipe<readonly number[]>({
  id: 'storage-by-library',
  sourceIds: ['bar-breaks-simple'],
  categories: ['bar'],
  description: 'Storage for each media library. Axis breaks keep the small bars visible.',
  notePrefix: 'Library',
  arbitrary: fc.array(fc.integer({ min: -9, max: 12 }), {
    minLength: LIBRARIES.length,
    maxLength: LIBRARIES.length,
  }),
  toRows: changes =>
    R.zip(LIBRARIES, changes).map(([library, change]) => ({
      Library: library.name,
      Storage: library.base + change,
    })),
  view: {
    viewName: 'Storage by library',
    viewType: 'bar-chart',
    propBindings: { xAxisProp: 'note.Library', yAxisProp: 'note.Storage' },
    literalOptions: {
      xAxisLabel: 'Library',
      yAxisLabel: 'Storage (GB)',
      echartsOption: JSON.stringify(BREAKS_OPTION, null, 2),
    },
  },
})
