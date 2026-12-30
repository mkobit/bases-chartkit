import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const FIRST_DAY = Temporal.PlainDate.from('2025-05-05')
const DAYS = R.range(0, 5)
const OPEN_HOUR = 9
const CLOSE_HOUR = 17
const HOURS = R.range(OPEN_HOUR, CLOSE_HOUR + 1)

// Chart Kit gives note times to the dataset as UTC, so the breaks and the axis
// labels also use UTC.
const OFFICE_HOURS_OPTION = toYamlOption({
  useUTC: true,
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis' },
  grid: { left: 60, right: 36, top: 44, bottom: 92 },
  xAxis: {
    type: 'time',
    interval: 1000 * 60 * 60 * 2,
    axisLabel: {
      hideOverlap: true,
      formatter: '{HH}:{mm}\n{ee}',
    },
    breaks: DAYS.slice(0, -1).map(day => ({
      start: `${FIRST_DAY.add({ days: day }).toString()}T${CLOSE_HOUR}:00:00Z`,
      end: `${FIRST_DAY.add({ days: day + 1 }).toString()}T0${OPEN_HOUR}:00:00Z`,
      gap: '2%',
    })),
    breakArea: { expandOnClick: false, zigzagAmplitude: 0 },
  },
  yAxis: { type: 'value', name: 'Open tickets', min: 0 },
  dataZoom: [{ type: 'inside' }, { type: 'slider', bottom: 10, height: 22, showDetail: false }],
  series: [
    {
      type: 'line',
      name: 'Open tickets',
      datasetId: 'bases',
      symbolSize: 5,
      areaStyle: { opacity: 0.3 },
      encode: { x: 'note.Time', y: 'note.Open', tooltip: 'note.Open' },
    },
  ],
})

export const openTicketsInOfficeHours = defineGalleryRecipe<readonly number[]>({
  id: 'open-tickets-in-office-hours',
  sourceIds: ['intraday-breaks-1'],
  categories: ['line'],
  description: 'Open tickets for each office hour. The time axis removes the nights.',
  notePrefix: 'Ticket',
  arbitrary: fc.array(fc.integer({ min: -4, max: 5 }), {
    minLength: DAYS.length * HOURS.length,
    maxLength: DAYS.length * HOURS.length,
  }),
  toRows: changes =>
    DAYS.flatMap(day =>
      HOURS.map((hour, index) => ({
        Time: FIRST_DAY.add({ days: day }).toPlainDateTime({ hour }),
        Open: Math.max(
          1,
          Math.round(16 + 3 * day + 11 * Math.sin((index / HOURS.length) * Math.PI)) +
            (changes[day * HOURS.length + index] ?? 0),
        ),
      })),
    ),
  view: {
    viewName: 'Open tickets in office hours',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OFFICE_HOURS_OPTION },
  },
})
