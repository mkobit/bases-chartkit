import * as fc from 'fast-check'
import * as R from 'remeda'
import { toTrendOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const TESTS = R.range(0, 40)

export const practiceAndTypingSpeed = defineGalleryRecipe<readonly number[]>({
  id: 'practice-and-typing-speed',
  sourceIds: ['scatter-logarithmic-regression'],
  categories: ['scatter'],
  description: 'Fast progress at the start and slow progress later, with a logarithmic trend.',
  notePrefix: 'Typing test',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: TESTS.length,
    maxLength: TESTS.length,
  }),
  toRows: changes =>
    R.zip(TESTS, changes).map(([test, change]) => {
      const hours = 1 + test * 1.5
      return { Hours: hours, Speed: Math.round(22 + 12.5 * Math.log(hours) + change / 28) }
    }),
  view: {
    viewName: 'Practice and typing speed',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: {
      echartsOption: toTrendOption({
        x: { key: 'note.Hours', title: 'Hours of practice' },
        y: { key: 'note.Speed', title: 'Speed (words per minute)' },
        method: 'logarithmic',
        name: 'Trend',
        color: '#c0392b',
      }),
    },
  },
})
