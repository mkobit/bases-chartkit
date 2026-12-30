import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

interface ChangeReason {
  readonly name: string
  readonly base: number
  readonly sign: 1 | -1
}

const WEEKS: readonly string[] = R.range(1, 11).map(
  week => `2025-W${String(week).padStart(2, '0')}`,
)

const CHANGE_REASONS: readonly ChangeReason[] = [
  { name: 'Added shifts', base: 10, sign: 1 },
  { name: 'Overtime', base: 5, sign: 1 },
  { name: 'Time off', base: 8, sign: -1 },
  { name: 'Reassigned', base: 4, sign: -1 },
]

export const scheduledHours = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'scheduled-hours',
  sourceIds: ['bar-negative2', 'bar-y-category-stack'],
  categories: ['bar'],
  description:
    'Weekly changes to scheduled hours as a horizontal stack with positive and negative series.',
  notePrefix: 'Schedule',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -3, max: 4 }), {
      minLength: CHANGE_REASONS.length,
      maxLength: CHANGE_REASONS.length,
    }),
    { minLength: WEEKS.length, maxLength: WEEKS.length },
  ),
  toRows: changes =>
    R.zip(WEEKS, changes).flatMap(([week, weekChanges], weekIndex) => {
      const wave = Math.round(3 * Math.sin((weekIndex / WEEKS.length) * 2 * Math.PI))
      return CHANGE_REASONS.map((reason, index) => {
        const adjustment = index % 2 === 0 ? wave : -Math.trunc(wave / 2)
        const magnitude = Math.max(1, reason.base + (weekChanges[index] ?? 0) + adjustment)
        return {
          Week: week,
          Reason: reason.name,
          Hours: reason.sign * magnitude,
        }
      })
    }),
  view: {
    viewName: 'Changes to scheduled hours',
    viewType: 'stacked-bar-chart',
    propBindings: {
      xAxisProp: 'note.Week',
      yAxisProp: 'note.Hours',
      seriesProp: 'note.Reason',
    },
    literalOptions: {
      showLegend: true,
      flipAxis: true,
      xAxisLabel: 'Week',
      yAxisLabel: 'Change in hours',
    },
  },
})
