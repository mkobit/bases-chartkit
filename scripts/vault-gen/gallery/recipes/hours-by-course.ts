import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const LESSONS = [
  { path: 'Science/Biology/Cells', base: 5 },
  { path: 'Science/Biology/Genetics', base: 8 },
  { path: 'Science/Physics/Motion', base: 6 },
  { path: 'Science/Physics/Light', base: 3 },
  { path: 'Languages/Spanish/Grammar', base: 9 },
  { path: 'Languages/Spanish/Listening', base: 6 },
  { path: 'Languages/Latin/Reading', base: 4 },
  { path: 'Arts/Drawing/Perspective', base: 7 },
  { path: 'Arts/Drawing/Portraits', base: 5 },
  { path: 'Arts/Music/Piano', base: 10 },
  { path: 'Arts/Music/Theory', base: 3 },
] as const

const VALUE_COLOR_OPTION = {
  visualMap: {
    type: 'continuous',
    min: 0,
    max: 36,
    calculable: true,
    left: 12,
    bottom: 12,
    text: ['Hours', ''],
    inRange: { color: ['#dcebf7', '#6fa8d6', '#1f5f99'] },
  },
  // The entry has no `type`, so it changes the series and keeps the data.
  series: { radius: [0, '88%'], label: { rotate: 'radial', minAngle: 8 } },
}

export const hoursByCourse = defineGalleryRecipe<readonly number[]>({
  id: 'hours-by-course',
  sourceIds: ['sunburst-visualMap'],
  categories: ['sunburst'],
  description: 'Study hours for each course and lesson. A darker segment has more hours.',
  notePrefix: 'Lesson',
  arbitrary: fc.array(fc.integer({ min: -2, max: 3 }), {
    minLength: LESSONS.length,
    maxLength: LESSONS.length,
  }),
  toRows: changes =>
    R.zip(LESSONS, changes).map(([lesson, change]) => ({
      Path: lesson.path,
      Hours: lesson.base + change,
    })),
  view: {
    viewName: 'Hours by course',
    viewType: 'sunburst-chart',
    propBindings: { xAxisProp: 'note.Path', valueProp: 'note.Hours' },
    literalOptions: { echartsOption: JSON.stringify(VALUE_COLOR_OPTION, null, 2) },
  },
})
