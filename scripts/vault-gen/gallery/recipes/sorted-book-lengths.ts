import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const BOOKS = [
  { title: 'Middlemarch', pages: 880 },
  { title: 'The Odyssey', pages: 541 },
  { title: 'Persuasion', pages: 249 },
  { title: 'Moby-Dick', pages: 635 },
  { title: 'Walden', pages: 352 },
  { title: 'Emma', pages: 474 },
  { title: 'Bleak House', pages: 989 },
  { title: 'Dracula', pages: 418 },
  { title: 'Frankenstein', pages: 280 },
  { title: 'Jane Eyre', pages: 532 },
  { title: 'Candide', pages: 129 },
  { title: 'Ivanhoe', pages: 502 },
] as const

// The `sort` transform puts the longest book first, for any sort in the view.
const SORTED_BOOKS_OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    {
      id: 'longest-first',
      fromDatasetId: 'bases',
      transform: { type: 'sort', config: { dimension: 'note.Pages', order: 'desc' } },
    },
  ],
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { left: 108, right: 56, top: 24, bottom: 52 },
  xAxis: { type: 'value', name: 'Pages', nameLocation: 'middle', nameGap: 30 },
  yAxis: { type: 'category', inverse: true, axisTick: { show: false } },
  series: [
    {
      type: 'bar',
      name: 'Pages',
      datasetId: 'longest-first',
      label: { show: true, position: 'right', formatter: '{@note.Pages}' },
      itemStyle: { color: '#2f6db5', borderRadius: [0, 4, 4, 0] },
      encode: { x: 'note.Pages', y: 'note.Book', tooltip: 'note.Pages' },
    },
  ],
})

export const sortedBookLengths = defineGalleryRecipe<readonly number[]>({
  id: 'sorted-book-lengths',
  sourceIds: ['data-transform-sort-bar'],
  categories: ['bar', 'dataset'],
  description: 'A dataset transform sorts the books by length, without a change to the notes.',
  notePrefix: 'Book',
  arbitrary: fc.array(fc.integer({ min: -20, max: 20 }), {
    minLength: BOOKS.length,
    maxLength: BOOKS.length,
  }),
  toRows: changes =>
    R.zip(BOOKS, changes).map(([book, change]) => ({
      Book: book.title,
      Pages: book.pages + change,
    })),
  view: {
    viewName: 'Sorted book lengths',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: SORTED_BOOKS_OPTION },
  },
})
