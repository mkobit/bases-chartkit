import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const SEASONS = [
  { year: 2024, left: 72 },
  { year: 2025, left: '56%' },
] as const
const DAY_COUNT = 91

// The two calendars read the same dataset. Each calendar shows only the dates
// in its range.
const WORKOUTS_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  visualMap: {
    type: 'piecewise',
    dimension: 'note.Minutes',
    orient: 'horizontal',
    left: 'center',
    bottom: 8,
    pieces: [
      { gt: 0, lte: 30, label: 'Up to 30 min', color: '#bfe3d0' },
      { gt: 30, lte: 60, label: '31–60 min', color: '#5fb58c' },
      { gt: 60, label: 'Over 60 min', color: '#1f7a55' },
    ],
  },
  calendar: SEASONS.map(({ year, left }) => ({
    orient: 'vertical',
    range: [`${year}-03-01`, `${year}-05-30`],
    left,
    top: 72,
    bottom: 56,
    width: '36%',
    cellSize: ['auto', 'auto'],
    itemStyle: { color: 'transparent', borderColor: 'rgba(128, 128, 128, 0.35)' },
    splitLine: { lineStyle: { color: '#808080' } },
    dayLabel: { firstDay: 1, color: '#808080' },
    monthLabel: { color: '#808080' },
    yearLabel: { position: 'top', margin: 34, fontSize: 16, color: '#808080' },
  })),
  series: SEASONS.map(({ year }, index) => ({
    type: 'heatmap',
    name: String(year),
    datasetId: 'bases',
    coordinateSystem: 'calendar',
    calendarIndex: index,
    encode: { time: 'note.Date', value: 'note.Minutes', tooltip: ['note.Date', 'note.Minutes'] },
  })),
})

export const workoutsInTwoSeasons = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'workouts-in-two-seasons',
  sourceIds: ['calendar-vertical', 'calendar-heatmap'],
  categories: ['calendar', 'heatmap'],
  description: 'Workout minutes on two vertical calendars, with three named color bands.',
  notePrefix: 'Workout',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: 0, max: 99 }), {
      minLength: DAY_COUNT,
      maxLength: DAY_COUNT,
    }),
    { minLength: SEASONS.length, maxLength: SEASONS.length },
  ),
  toRows: chances =>
    R.zip(SEASONS, chances).flatMap(([{ year }, seasonChances]) =>
      seasonChances.flatMap((chance, day) =>
        chance < 45
          ? []
          : [
              {
                Date: Temporal.PlainDate.from(`${year}-03-01`).add({ days: day }),
                Minutes: Math.round(((chance - 38) * (year === 2024 ? 1.15 : 1.6)) / 5) * 5,
              },
            ],
      ),
    ),
  view: {
    viewName: 'Workouts in two seasons',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: WORKOUTS_OPTION },
  },
})
