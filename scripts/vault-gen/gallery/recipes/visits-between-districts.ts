import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const DISTRICTS = ['Old Town', 'Harbor', 'Hillside', 'Market', 'Riverside'] as const

// One pair for each direction, so the chart can show that more people go to a
// district than come from it.
const DISTRICT_PAIRS = DISTRICTS.flatMap(from =>
  DISTRICTS.filter(to => to !== from).map(to => ({ from, to })),
)

// Visits to each district for one visit to Hillside.
const ATTRACTION: Readonly<Record<(typeof DISTRICTS)[number], number>> = {
  'Old Town': 4,
  'Harbor': 2,
  'Hillside': 1,
  'Market': 5,
  'Riverside': 3,
}

export const visitsBetweenDistricts = defineGalleryRecipe<readonly number[]>({
  id: 'visits-between-districts',
  sourceIds: ['chord-simple'],
  categories: ['chord'],
  description: 'Visits in both directions between the districts of a town in one day.',
  notePrefix: 'Visits',
  arbitrary: fc.array(fc.noBias(fc.integer({ min: 20, max: 60 })), {
    minLength: DISTRICT_PAIRS.length,
    maxLength: DISTRICT_PAIRS.length,
  }),
  toRows: rolls =>
    R.zip(DISTRICT_PAIRS, rolls).map(([{ from, to }, roll]) => ({
      From: from,
      To: to,
      Visits: roll * ATTRACTION[to],
    })),
  view: {
    viewName: 'Visits between districts',
    viewType: 'chord-chart',
    propBindings: {
      sourceProp: 'note.From',
      targetProp: 'note.To',
      valueProp: 'note.Visits',
    },
    literalOptions: { showLegend: true },
  },
})
