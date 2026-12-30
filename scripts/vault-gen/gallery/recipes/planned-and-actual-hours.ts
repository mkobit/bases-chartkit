import * as fc from 'fast-check'
import * as R from 'remeda'
import { toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const SPRINTS = R.range(1, 9).map(sprint => `Sprint ${sprint}`)
const TEAMS = [
  { name: 'Design', base: 34, color: '#2f6db5' },
  { name: 'Build', base: 88, color: '#0f8a7e' },
  { name: 'Test', base: 41, color: '#c0752a' },
] as const
const KINDS = [
  { name: 'Planned', opacity: 0.45 },
  { name: 'Actual', opacity: 1 },
] as const

const STACKS = KINDS.flatMap(kind =>
  TEAMS.map(team => ({ kind, team, id: toDatasetId(`${kind.name} ${team.name}`) })),
)

// Each sprint has two stacks: the planned hours and the actual hours.
const PLANNED_AND_ACTUAL_OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    ...STACKS.map(({ id, kind, team }) => ({
      id,
      fromDatasetId: 'bases',
      transform: {
        type: 'filter',
        config: {
          and: [
            { 'dimension': 'note.Kind', '=': kind.name },
            { 'dimension': 'note.Team', '=': team.name },
          ],
        },
      },
    })),
  ],
  legend: { top: 8, left: 12, width: '76%' },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { left: 60, right: 24, top: 88, bottom: 40 },
  xAxis: { type: 'category', axisLabel: { hideOverlap: true } },
  yAxis: { type: 'value', name: 'Hours' },
  series: STACKS.map(({ id, kind, team }) => ({
    type: 'bar',
    name: `${kind.name}: ${team.name}`,
    datasetId: id,
    stack: kind.name,
    barGap: '8%',
    itemStyle: { color: team.color, opacity: kind.opacity },
    emphasis: { focus: 'series' },
    encode: { x: 'note.Sprint', y: 'note.Hours', tooltip: 'note.Hours' },
  })),
})

export const plannedAndActualHours = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'planned-and-actual-hours',
  sourceIds: ['bar-stack'],
  categories: ['bar'],
  description: 'Two stacks for each sprint compare the planned and the actual hours of each team.',
  notePrefix: 'Hours',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -9, max: 16 }), {
      minLength: STACKS.length,
      maxLength: STACKS.length,
    }),
    { minLength: SPRINTS.length, maxLength: SPRINTS.length },
  ),
  toRows: changes =>
    R.zip(SPRINTS, changes).flatMap(([sprint, sprintChanges], sprintIndex) =>
      STACKS.map(({ kind, team }, index) => ({
        Sprint: sprint,
        Kind: kind.name,
        Team: team.name,
        Hours: Math.round(
          team.base * (1 + 0.2 * Math.sin(sprintIndex / 1.6)) +
            (kind.name === 'Planned' ? 0 : (sprintChanges[index] ?? 0)),
        ),
      })),
    ),
  view: {
    viewName: 'Planned and actual hours',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: PLANNED_AND_ACTUAL_OPTION },
  },
})
