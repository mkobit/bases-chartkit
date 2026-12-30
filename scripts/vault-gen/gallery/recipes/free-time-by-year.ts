import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const YEARS = R.range(2010, 2026)
const HOBBIES = ['Television', 'Reading', 'Sport', 'Cooking', 'Games'] as const

const YEAR_COLOR_OPTION = {
  // `Games` grows each year, so its value gives later years a darker color.
  visualMap: {
    type: 'continuous',
    show: false,
    dimension: HOBBIES.length - 1,
    min: 30,
    max: 185,
    inRange: { color: ['#f0c27a', '#d9643a', '#7a1f4f'] },
  },
  legend: { type: 'scroll' },
  // The entry has no `type`, so it changes the series and keeps the data.
  series: { symbol: 'none', emphasis: { lineStyle: { width: 4 }, areaStyle: { opacity: 0.3 } } },
}

export const freeTimeByYear = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'free-time-by-year',
  sourceIds: ['radar2'],
  categories: ['radar'],
  description: 'Free time for each year on one radar. Later years have a darker line.',
  notePrefix: 'Year',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -5, max: 5 }), {
      minLength: HOBBIES.length - 1,
      maxLength: HOBBIES.length - 1,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).map(([year, [tv = 0, reading = 0, sport = 0, cooking = 0]], index) => ({
      Year: String(year),
      Television: 190 - 8 * index + tv,
      Reading: 110 - 3 * index + reading,
      Sport: 45 + 6 * index + sport,
      Cooking: 70 + 4 * index + cooking,
      Games: 30 + 10 * index,
    })),
  view: {
    viewName: 'Free time by year',
    viewType: 'radar-chart',
    propBindings: {
      xAxisProp: 'note.Year',
      metricProps: HOBBIES.map(hobby => `note.${hobby}`).join(', '),
    },
    literalOptions: {
      showLegend: true,
      echartsOption: JSON.stringify(YEAR_COLOR_OPTION, null, 2),
    },
  },
})
