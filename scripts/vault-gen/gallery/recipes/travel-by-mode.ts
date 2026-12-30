import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const MODES = [
  { name: 'Train', base: 148 },
  { name: 'Bicycle', base: 112 },
  { name: 'Car', base: 76 },
  { name: 'Bus', base: 54 },
  { name: 'Walk', base: 97 },
] as const

// `rich` gives each part of a label its own style. The colors have sufficient
// contrast in light and dark mode because the label has its own background.
const RICH_LABEL_OPTION = {
  series: {
    radius: ['30%', '58%'],
    labelLine: { length: 18, length2: 14 },
    label: {
      show: true,
      formatter: '{name|{b}}\n{line|}\n{trips|{@value} trips}  {share|{d}%}',
      backgroundColor: '#f4f6fa',
      borderColor: '#8c8d8e',
      borderWidth: 1,
      borderRadius: 4,
      padding: [0, 8],
      rich: {
        name: { color: '#2b2f36', fontWeight: 'bold', lineHeight: 24 },
        line: { borderColor: '#b8bcc4', width: '100%', borderWidth: 0.5, height: 0 },
        trips: { color: '#4c5058', lineHeight: 26 },
        share: {
          color: '#ffffff',
          backgroundColor: '#4c5058',
          padding: [3, 5],
          borderRadius: 4,
        },
      },
    },
  },
}

export const travelByMode = defineGalleryRecipe<readonly number[]>({
  id: 'travel-by-mode',
  sourceIds: ['pie-rich-text'],
  categories: ['pie', 'rich'],
  description: 'Trips for each travel mode, with a styled label box for each slice.',
  notePrefix: 'Travel',
  arbitrary: fc.array(fc.integer({ min: -12, max: 14 }), {
    minLength: MODES.length,
    maxLength: MODES.length,
  }),
  toRows: changes =>
    R.zip(MODES, changes).map(([mode, change]) => ({
      Mode: mode.name,
      Trips: mode.base + change,
    })),
  view: {
    viewName: 'Travel by mode',
    viewType: 'pie-chart',
    propBindings: { xAxisProp: 'note.Mode', yAxisProp: 'note.Trips' },
    literalOptions: { echartsOption: JSON.stringify(RICH_LABEL_OPTION, null, 2) },
  },
})
