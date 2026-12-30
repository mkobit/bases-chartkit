import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-03-01')
const DAYS = R.range(0, 50)

interface RiverDay {
  readonly rain: number
  readonly flow: number
}

const RIVER_OPTION = {
  grid: { left: 70, right: 70, top: 64, bottom: 52 },
  yAxis: [
    { type: 'value', name: 'River flow (m³/s)', max: 160, interval: 40 },
    // The rain bars hang from the top, so they do not cover the flow area.
    {
      type: 'value',
      name: 'Rainfall (mm)',
      nameLocation: 'start',
      inverse: true,
      max: 80,
      interval: 20,
      splitLine: { show: false },
    },
  ],
  // The entries have no `type`, so they change the series and keep the data.
  series: [
    { showSymbol: false, lineStyle: { width: 2 }, areaStyle: { opacity: 0.35 } },
    { itemStyle: { color: '#0f8a7e' } },
  ],
  dataZoom: [
    { type: 'inside', start: 0, end: 100 },
    { type: 'slider', start: 0, end: 100, bottom: 8, height: 22, showDetail: false },
  ],
}

export const rainAndRiverFlow = defineGalleryRecipe<readonly number[]>({
  id: 'rain-and-river-flow',
  sourceIds: ['area-rainfall'],
  categories: ['line', 'dataZoom'],
  description: 'Daily river flow as an area, with rainfall bars that hang from the top.',
  notePrefix: 'River',
  arbitrary: fc.array(fc.integer({ min: 0, max: 100 }), {
    minLength: DAYS.length,
    maxLength: DAYS.length,
  }),
  toRows: chances =>
    R.pipe(
      chances,
      R.map((chance, day) =>
        chance > 62 ? Math.round((chance - 58) * (0.6 + 0.4 * Math.sin(day / 6))) : 0,
      ),
      // The river rises after rain and then falls slowly.
      R.mapWithFeedback(
        (previous: RiverDay, rain: number): RiverDay => ({
          rain,
          flow: Math.round(18 + (previous.flow - 18) * 0.78 + previous.rain * 1.1 + rain * 0.5),
        }),
        { rain: 0, flow: 34 },
      ),
      R.map(({ rain, flow }, day) => ({
        Day: START_DAY.add({ days: day }),
        Flow: flow,
        Rainfall: rain,
      })),
    ),
  view: {
    viewName: 'Rain and river flow',
    viewType: 'combo-chart',
    propBindings: {
      xAxisProp: 'formula.Date',
      yAxisProp: 'note.Flow',
      overlayProp: 'note.Rainfall',
    },
    formulas: { Date: 'Day.format("YYYY-MM-DD")' },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Day',
      primaryType: 'line',
      overlayType: 'bar',
      overlayDualAxis: true,
      yAxisLabel: 'River flow (m³/s)',
      overlayYAxisLabel: 'Rainfall (mm)',
      echartsOption: JSON.stringify(RIVER_OPTION, null, 2),
    },
  },
})
