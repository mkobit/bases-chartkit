import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const GENRES = [
  { name: 'Science Fiction and Space Opera', base: 84 },
  { name: 'Historical Mystery and Detective', base: 68 },
  { name: 'Narrative Nonfiction and Essays', base: 62 },
  { name: 'Urban Fantasy and Folklore', base: 54 },
  { name: 'Literary Fiction and Short Stories', base: 76 },
  { name: 'Biographical and Memoir Writing', base: 48 },
  { name: 'Speculative Climate Fiction', base: 36 },
  { name: 'Natural History and Field Guides', base: 44 },
  { name: 'Classic World Literature', base: 58 },
  { name: 'Architecture and Urban Design', base: 32 },
  { name: 'Comparative Mythology Studies', base: 28 },
  { name: 'Culinary History and Cookbooks', base: 40 },
  { name: 'Independent Graphic Novels', base: 46 },
  { name: 'Modern Poetry and Anthologies', base: 24 },
  { name: 'Behavioral Economics and Policy', base: 38 },
  { name: 'Expedition and Travel Writing', base: 34 },
] as const

export const collectionByGenre = defineGalleryRecipe<readonly number[]>({
  id: 'collection-by-genre',
  sourceIds: ['pie-legend'],
  categories: ['pie'],
  description: 'A pie chart with long genre labels and a scrollable vertical legend.',
  notePrefix: 'Genre',
  arbitrary: fc.array(fc.integer({ min: -10, max: 14 }), {
    minLength: GENRES.length,
    maxLength: GENRES.length,
  }),
  toRows: offsets =>
    R.zip(GENRES, offsets).map(([genre, offset]) => ({
      Genre: genre.name,
      Items: Math.max(5, genre.base + offset),
    })),
  view: {
    viewName: 'Collection by genre',
    viewType: 'pie-chart',
    propBindings: {
      xAxisProp: 'note.Genre',
      yAxisProp: 'note.Items',
    },
    literalOptions: {
      showLegend: true,
      legendPosition: 'right',
    },
  },
})
