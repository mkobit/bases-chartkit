import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const
const HOURS = R.range(7, 19)
const ROW_HEIGHT = 18

// Each day has its own axis. The scale sets the size of a point, not its color.
const MESSAGES_OPTION = toYamlOption({
  dataset: filterDatasets('note.Day', DAYS),
  tooltip: { trigger: 'item', position: 'top' },
  title: DAYS.map((day, index) => ({
    text: day,
    left: 12,
    top: `${index * ROW_HEIGHT + 7}%`,
    textStyle: { fontSize: 13, fontWeight: 'normal' },
  })),
  singleAxis: DAYS.map((_, index) => ({
    type: 'category',
    boundaryGap: false,
    data: HOURS.map(hour => `${String(hour).padStart(2, '0')}:00`),
    left: 124,
    right: 40,
    top: `${index * ROW_HEIGHT + 3}%`,
    height: `${ROW_HEIGHT - 8}%`,
    axisLabel: { show: index === DAYS.length - 1, interval: 1 },
    axisTick: { show: index === DAYS.length - 1 },
  })),
  visualMap: {
    show: false,
    dimension: 'note.Messages',
    min: 0,
    max: 40,
    inRange: { symbolSize: [2, 46] },
  },
  series: DAYS.map((day, index) => ({
    type: 'scatter',
    name: day,
    datasetId: toDatasetId(day),
    coordinateSystem: 'singleAxis',
    singleAxisIndex: index,
    itemStyle: { opacity: 0.8 },
    encode: { single: 'note.Hour', tooltip: ['note.Hour', 'note.Messages'] },
  })),
})

export const messagesByHour = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'messages-by-hour',
  sourceIds: ['scatter-single-axis'],
  categories: ['scatter'],
  description: 'Messages for each work hour. A larger point shows more messages.',
  notePrefix: 'Message',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -6, max: 9 }), {
      minLength: HOURS.length,
      maxLength: HOURS.length,
    }),
    { minLength: DAYS.length, maxLength: DAYS.length },
  ),
  toRows: changes =>
    R.zip(DAYS, changes).flatMap(([day, dayChanges]) =>
      HOURS.map((hour, index) => ({
        Day: day,
        Hour: `${String(hour).padStart(2, '0')}:00`,
        Messages: Math.max(
          0,
          Math.round(17 + 12 * Math.sin(((hour - 7) / 11) * Math.PI * 2.2)) +
            (dayChanges[index] ?? 0),
        ),
      })),
    ),
  view: {
    viewName: 'Messages by hour',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: MESSAGES_OPTION },
  },
})
