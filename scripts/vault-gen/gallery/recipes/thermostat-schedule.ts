import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const HOURS = R.range(0, 24)
// Each stage starts at an hour and stays until the next stage.
const ZONES = [
  { name: 'Bedroom', stages: [17, 20, 18, 18, 21] },
  { name: 'Living room', stages: [16, 19, 17, 20, 22] },
  { name: 'Office', stages: [15, 18, 22, 21, 16] },
] as const
const STAGE_STARTS = [0, 6, 9, 14, 18] as const

const STEP_OPTION = {
  yAxis: { scale: true, axisLabel: { formatter: '{value} °C' } },
  // The entry has no `type`, so it changes every series and keeps the data.
  series: { step: 'end', symbolSize: 5, lineStyle: { width: 3 } },
}

export const thermostatSchedule = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'thermostat-schedule',
  sourceIds: ['line-step'],
  categories: ['line'],
  description: 'Target temperatures for each hour as stepped lines, one line for each room.',
  notePrefix: 'Thermostat',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: 0, max: 1 }), {
      minLength: STAGE_STARTS.length,
      maxLength: STAGE_STARTS.length,
    }),
    { minLength: ZONES.length, maxLength: ZONES.length },
  ),
  toRows: changes =>
    HOURS.flatMap(hour => {
      const stage = R.findLastIndex(STAGE_STARTS, start => start <= hour)
      return ZONES.map((zone, index) => ({
        Hour: `${String(hour).padStart(2, '0')}:00`,
        Room: zone.name,
        Target: (zone.stages[stage] ?? 18) + (changes[index]?.[stage] ?? 0),
      }))
    }),
  view: {
    viewName: 'Thermostat schedule',
    viewType: 'line-chart',
    propBindings: {
      xAxisProp: 'note.Hour',
      yAxisProp: 'note.Target',
      seriesProp: 'note.Room',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Hour',
      yAxisLabel: 'Target temperature (°C)',
      echartsOption: JSON.stringify(STEP_OPTION, null, 2),
    },
  },
})
