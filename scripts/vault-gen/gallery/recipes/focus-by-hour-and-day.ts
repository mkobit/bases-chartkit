import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = R.range(0, 24).map(hour => `${String(hour).padStart(2, '0')}:00`)
const SLOTS = DAYS.flatMap((day, row) =>
  HOURS.map((hour, index) => ({ day, hour, index, isWeekend: row > 4 })),
)

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  polar: { center: ['50%', '46%'], radius: ['14%', '84%'] },
  angleAxis: {
    type: 'category',
    data: HOURS,
    boundaryGap: false,
    startAngle: 90,
    axisLine: { show: false },
    axisTick: { show: false },
  },
  radiusAxis: {
    type: 'category',
    data: DAYS,
    z: 5,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { interval: 0, color: '#222222', textBorderColor: '#ffffff', textBorderWidth: 3 },
  },
  visualMap: {
    type: 'continuous',
    dimension: 'note.Minutes',
    min: 0,
    max: 45,
    orient: 'horizontal',
    left: 'center',
    bottom: 2,
    text: ['45 min', '0'],
    inRange: { color: ['#dbe7f5', '#5b9bd5', '#123f73'] },
  },
  series: [
    {
      type: 'custom',
      name: 'Focus',
      datasetId: 'bases',
      coordinateSystem: 'polar',
      renderItem: 'chartkit:sector',
      encode: { radius: 'note.Day', angle: 'note.Hour', tooltip: 'note.Minutes' },
    },
  ],
})

export const focusByHourAndDay = defineGalleryRecipe<readonly number[]>({
  id: 'focus-by-hour-and-day',
  sourceIds: ['custom-polar-heatmap'],
  categories: ['custom', 'heatmap'],
  description: 'A heat map on polar axes: the angle is the hour and each ring is a weekday.',
  notePrefix: 'Focus',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: SLOTS.length,
    maxLength: SLOTS.length,
  }),
  toRows: changes =>
    R.zip(SLOTS, changes).map(([slot, change]) => ({
      Day: slot.day,
      Hour: slot.hour,
      Minutes: Math.max(
        0,
        Math.round(
          (slot.isWeekend ? 9 : 34) * Math.exp(-((slot.index - 10) ** 2) / 18) +
            (slot.isWeekend ? 6 : 16) * Math.exp(-((slot.index - 15) ** 2) / 8) +
            change / 22,
        ),
      ),
    })),
  view: {
    viewName: 'Focus by hour and day',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
