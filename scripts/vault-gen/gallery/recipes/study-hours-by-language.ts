import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const YEARS = ['2023', '2024', '2025'] as const
const LANGUAGES = [
  { name: 'Spanish', base: 96 },
  { name: 'Japanese', base: 142 },
  { name: 'French', base: 58 },
  { name: 'Korean', base: 81 },
  { name: 'Portuguese', base: 37 },
  { name: 'German', base: 69 },
] as const

export const studyHoursByLanguage = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'study-hours-by-language',
  sourceIds: ['bar-y-category'],
  categories: ['bar'],
  description: 'Study hours for each language as horizontal bars, with one bar for each year.',
  notePrefix: 'Study',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -28, max: 40 }), {
      minLength: LANGUAGES.length,
      maxLength: LANGUAGES.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([year, yearChanges], yearIndex) =>
      LANGUAGES.map((language, index) => ({
        Year: `Year ${year}`,
        Language: language.name,
        Hours: language.base + 9 * yearIndex + (yearChanges[index] ?? 0),
      })),
    ),
  view: {
    viewName: 'Study hours by language',
    viewType: 'bar-chart',
    propBindings: {
      xAxisProp: 'note.Language',
      yAxisProp: 'note.Hours',
      seriesProp: 'note.Year',
    },
    literalOptions: {
      showLegend: true,
      flipAxis: true,
      xAxisLabel: 'Language',
      yAxisLabel: 'Hours',
    },
  },
})
