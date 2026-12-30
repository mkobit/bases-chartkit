import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

// The legend must need more height than the chart has, so that it shows page
// controls at desktop size.
const GENRES = [
  { name: 'Science fiction and space opera', base: 84 },
  { name: 'Historical mystery and detective', base: 68 },
  { name: 'Narrative nonfiction and essays', base: 62 },
  { name: 'Urban fantasy and folklore', base: 54 },
  { name: 'Literary fiction and short stories', base: 76 },
  { name: 'Biography and memoir', base: 48 },
  { name: 'Speculative climate fiction', base: 36 },
  { name: 'Natural history and field guides', base: 44 },
  { name: 'Classic world literature', base: 58 },
  { name: 'Architecture and urban design', base: 32 },
  { name: 'Comparative mythology', base: 28 },
  { name: 'Culinary history and cookbooks', base: 40 },
  { name: 'Independent graphic novels', base: 46 },
  { name: 'Modern poetry and anthologies', base: 24 },
  { name: 'Behavioral economics and policy', base: 38 },
  { name: 'Expedition and travel writing', base: 34 },
  { name: 'Astronomy and space exploration', base: 42 },
  { name: "Children's picture books", base: 52 },
  { name: 'Gardening and home projects', base: 26 },
  { name: 'Philosophy and ethics', base: 30 },
  { name: 'Theater and screenwriting', base: 22 },
  { name: 'Music history and criticism', base: 27 },
  { name: 'Language learning and grammar', base: 25 },
  { name: 'Photography and visual arts', base: 33 },
  { name: 'Horror and gothic fiction', base: 37 },
  { name: 'Sports history and biography', base: 29 },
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
