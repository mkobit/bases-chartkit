import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const COFFEES = [
  { name: 'Highland', acidity: 8, body: 4, sweetness: 7, bitterness: 3 },
  { name: 'Riverside', acidity: 5, body: 6, sweetness: 6, bitterness: 5 },
  { name: 'Sunrise', acidity: 7, body: 3, sweetness: 8, bitterness: 2 },
  { name: 'Old Mill', acidity: 3, body: 8, sweetness: 4, bitterness: 7 },
  { name: 'Copper', acidity: 4, body: 7, sweetness: 5, bitterness: 6 },
  { name: 'Harvest', acidity: 6, body: 5, sweetness: 7, bitterness: 4 },
  { name: 'Cloud forest', acidity: 9, body: 4, sweetness: 8, bitterness: 3 },
  { name: 'Lakeshore', acidity: 5, body: 5, sweetness: 5, bitterness: 5 },
  { name: 'Granite', acidity: 2, body: 9, sweetness: 3, bitterness: 8 },
  { name: 'Amber', acidity: 6, body: 6, sweetness: 8, bitterness: 3 },
  { name: 'Juniper', acidity: 7, body: 5, sweetness: 4, bitterness: 6 },
  { name: 'Twilight', acidity: 3, body: 7, sweetness: 6, bitterness: 7 },
] as const

const SCORE_COLOR_OPTION = {
  visualMap: {
    show: true,
    type: 'continuous',
    min: 60,
    max: 95,
    dimension: 4,
    calculable: true,
    right: 8,
    top: 'middle',
    text: ['Score', ''],
    inRange: { color: ['#c8442c', '#d9a441', '#2f7fb8'] },
  },
  parallel: { right: 130 },
  // The entry has no `type`, so it changes the series and keeps the data.
  series: { lineStyle: { width: 3, opacity: 0.85 } },
}

export const coffeeTastings = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'coffee-tastings',
  sourceIds: ['parallel-aqi'],
  categories: ['parallel'],
  description: 'Coffee tasting values on parallel axes. The line color shows the final score.',
  notePrefix: 'Coffee',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -5, max: 5 }), {
      minLength: 4,
      maxLength: 4,
    }),
    { minLength: COFFEES.length, maxLength: COFFEES.length },
  ),
  toRows: changes =>
    R.zip(COFFEES, changes).map(
      ([coffee, [acidity = 0, body = 0, sweetness = 0, bitterness = 0]]) => ({
        Coffee: coffee.name,
        Acidity: coffee.acidity + acidity / 10,
        Body: coffee.body + body / 10,
        Sweetness: coffee.sweetness + sweetness / 10,
        Bitterness: coffee.bitterness + bitterness / 10,
        Score: Math.round(
          70 + 2.6 * coffee.sweetness + 0.8 * coffee.acidity - 1.2 * coffee.bitterness,
        ),
      }),
    ),
  view: {
    viewName: 'Coffee tastings',
    viewType: 'parallel-chart',
    propBindings: {
      xProp: 'note.Acidity, note.Body, note.Sweetness, note.Bitterness, note.Score',
    },
    literalOptions: { echartsOption: JSON.stringify(SCORE_COLOR_OPTION, null, 2) },
  },
})
