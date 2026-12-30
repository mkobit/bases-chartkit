import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-01-06')
const WEEKS = R.range(0, 18)
const ACTIVITIES = [
  { name: 'Deep work', base: 14, phase: 0, from: '#2f6db5', to: '#9cc3ee' },
  { name: 'Meetings', base: 9, phase: 2, from: '#0f8a7e', to: '#8fd6cc' },
  { name: 'Learning', base: 5, phase: 4, from: '#b5681d', to: '#efc48e' },
  { name: 'Admin', base: 4, phase: 1, from: '#8a4a9e', to: '#d3a9e0' },
] as const

const TIME_BY_ACTIVITY_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Activity',
    ACTIVITIES.map(activity => activity.name),
  ),
  legend: { top: 8, icon: 'roundRect' },
  tooltip: { trigger: 'axis' },
  grid: { left: 60, right: 28, top: 56, bottom: 56 },
  xAxis: {
    type: 'time',
    name: 'Week starting',
    nameLocation: 'middle',
    nameGap: 32,
    axisLabel: { hideOverlap: true },
  },
  yAxis: { type: 'value', name: 'Hours' },
  series: ACTIVITIES.map(activity => ({
    type: 'line',
    name: activity.name,
    datasetId: toDatasetId(activity.name),
    stack: 'total',
    smooth: true,
    showSymbol: false,
    lineStyle: { width: 0 },
    itemStyle: { color: activity.from },
    areaStyle: {
      opacity: 0.9,
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: activity.from },
          { offset: 1, color: activity.to },
        ],
      },
    },
    encode: { x: 'note.Week', y: 'note.Hours', tooltip: 'note.Hours' },
  })),
})

export const timeByActivity = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'time-by-activity',
  sourceIds: ['area-stack-gradient'],
  categories: ['line'],
  description: 'Weekly hours for each activity as smooth stacked areas with gradient fills.',
  notePrefix: 'Activity',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -2, max: 3 }), {
      minLength: ACTIVITIES.length,
      maxLength: ACTIVITIES.length,
    }),
    { minLength: WEEKS.length, maxLength: WEEKS.length },
  ),
  toRows: changes =>
    R.zip(WEEKS, changes).flatMap(([week, weekChanges]) =>
      ACTIVITIES.map((activity, index) => ({
        Week: START_DAY.add({ weeks: week }),
        Activity: activity.name,
        Hours: Math.max(
          1,
          Math.round(activity.base * (1 + 0.35 * Math.sin((week + activity.phase) / 2.2))) +
            (weekChanges[index] ?? 0),
        ),
      })),
    ),
  view: {
    viewName: 'Time by activity',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TIME_BY_ACTIVITY_OPTION },
  },
})
