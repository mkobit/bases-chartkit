import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
const PARTS = [
  { name: 'Sleep', weekday: 7, weekend: 8.5, color: '#35507a', label: '#ffffff' },
  { name: 'Work', weekday: 8, weekend: 1, color: '#2a7f76', label: '#ffffff' },
  { name: 'Chores', weekday: 2, weekend: 4, color: '#e0a458', label: '#1c1c1c' },
  { name: 'Leisure', weekday: 3.5, weekend: 7, color: '#c9b6e4', label: '#1c1c1c' },
] as const
const TOTAL = PARTS.map(part => part.name).join(' + ')

const SHARE_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { top: 8 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { left: 64, right: 24, top: 56, bottom: 64 },
  xAxis: { type: 'category', axisLabel: { interval: 0, rotate: 35 } },
  yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
  series: PARTS.map(part => ({
    type: 'bar',
    name: part.name,
    datasetId: 'bases',
    stack: 'day',
    barWidth: '64%',
    itemStyle: { color: part.color },
    label: { show: true, color: part.label, formatter: `{@formula.${part.name}Share}%` },
    labelLayout: { hideOverlap: true },
    encode: {
      x: 'note.Day',
      y: `formula.${part.name}Share`,
      tooltip: `formula.${part.name}Share`,
    },
  })),
})

export const shareOfDay = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'share-of-day',
  sourceIds: ['bar-stack-normalization'],
  categories: ['bar'],
  description: 'Bases formulas change logged hours into a percentage of each day.',
  notePrefix: 'Day',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -3, max: 4 }), {
      minLength: PARTS.length,
      maxLength: PARTS.length,
    }),
    { minLength: DAYS.length, maxLength: DAYS.length },
  ),
  toRows: changes =>
    R.zip(DAYS, changes).map(([day, dayChanges], dayIndex) => ({
      Day: day,
      ...R.mapToObj([...PARTS.entries()], ([index, part]) => [
        part.name,
        Math.max(0.5, (dayIndex < 5 ? part.weekday : part.weekend) + (dayChanges[index] ?? 0) / 4),
      ]),
    })),
  view: {
    viewName: 'Share of day',
    viewType: 'echarts',
    propBindings: {},
    formulas: R.mapToObj(PARTS, part => [
      `${part.name}Share`,
      `(${part.name} / (${TOTAL}) * 100).round(1)`,
    ]),
    literalOptions: { echartsOption: SHARE_OPTION },
  },
})
