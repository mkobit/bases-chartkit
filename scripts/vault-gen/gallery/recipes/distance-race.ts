import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-01-05')
const WEEKS = R.range(0, 20)
const ACTIVITIES = [
  { name: 'Cycling', weekly: 46, start: 6 },
  { name: 'Running', weekly: 24, start: 0 },
  { name: 'Walking', weekly: 28, start: 0 },
  { name: 'Rowing', weekly: 15, start: 0 },
  { name: 'Swimming', weekly: 5, start: 2 },
] as const

const DISTANCE_RACE_OPTION = toYamlOption({
  animationDuration: 6000,
  dataset: filterDatasets(
    'note.Activity',
    ACTIVITIES.map(activity => activity.name),
  ),
  tooltip: { trigger: 'axis', order: 'valueDesc' },
  grid: { left: 64, right: 110, top: 44, bottom: 56 },
  xAxis: {
    type: 'time',
    name: 'Week ending',
    nameLocation: 'middle',
    nameGap: 32,
    axisLabel: { hideOverlap: true },
  },
  yAxis: { type: 'value', name: 'Total (km)' },
  series: ACTIVITIES.map(activity => ({
    type: 'line',
    name: activity.name,
    datasetId: toDatasetId(activity.name),
    showSymbol: false,
    lineStyle: { width: 3 },
    endLabel: { show: true, formatter: '{a}' },
    labelLayout: { moveOverlap: 'shiftY' },
    emphasis: { focus: 'series' },
    encode: { x: 'note.Week', y: 'note.Total', tooltip: 'note.Total' },
  })),
})

export const distanceRace = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'distance-race',
  sourceIds: ['line-race'],
  categories: ['line', 'dataset'],
  description: 'The total distance for each activity, drawn as an animated race of lines.',
  notePrefix: 'Distance',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: 35, max: 165 }), {
      minLength: WEEKS.length,
      maxLength: WEEKS.length,
    }),
    { minLength: ACTIVITIES.length, maxLength: ACTIVITIES.length },
  ),
  toRows: percentages =>
    R.zip(ACTIVITIES, percentages).flatMap(([activity, weekPercentages]) =>
      R.pipe(
        weekPercentages,
        R.map((percentage, week) =>
          week < activity.start ? 0 : Math.round((activity.weekly * percentage) / 100),
        ),
        R.mapWithFeedback((total, distance) => total + distance, 0),
        R.map((total, week) => ({
          Week: START_DAY.add({ weeks: week }),
          Activity: activity.name,
          Total: total,
        })),
      ),
    ),
  view: {
    viewName: 'Distance race',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: DISTANCE_RACE_OPTION },
  },
})
