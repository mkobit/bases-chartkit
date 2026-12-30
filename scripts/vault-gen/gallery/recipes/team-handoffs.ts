import * as fc from 'fast-check'
import { defineGalleryRecipe } from '../recipe'

const TEAMS = [
  { name: 'Research', area: 'Discover' },
  { name: 'Design', area: 'Discover' },
  { name: 'Product', area: 'Discover' },
  { name: 'Mobile', area: 'Build' },
  { name: 'Web', area: 'Build' },
  { name: 'Platform', area: 'Build' },
  { name: 'Data', area: 'Build' },
  { name: 'Quality', area: 'Operate' },
  { name: 'Security', area: 'Operate' },
  { name: 'Support', area: 'Operate' },
] as const
const STEPS = [1, 3] as const

const CIRCULAR_OPTION = {
  // The entry has no `type`, so it changes the series and keeps the data.
  series: {
    layout: 'circular',
    top: 100,
    bottom: 64,
    circular: { rotateLabel: true },
    lineStyle: { color: 'source', curveness: 0.3, opacity: 0.7 },
    emphasis: { focus: 'adjacency', lineStyle: { width: 6 } },
  },
}

export const teamHandoffs = defineGalleryRecipe<readonly number[]>({
  id: 'team-handoffs',
  sourceIds: ['graph-circular-layout'],
  categories: ['graph'],
  description: 'Handoffs between teams, with the teams on a circle and curved links.',
  notePrefix: 'Handoff',
  arbitrary: fc.array(fc.integer({ min: 1, max: 9 }), {
    minLength: TEAMS.length * STEPS.length,
    maxLength: TEAMS.length * STEPS.length,
  }),
  toRows: counts =>
    TEAMS.flatMap((team, index) =>
      STEPS.map((step, stepIndex) => ({
        From: team.name,
        To: TEAMS[(index + step) % TEAMS.length]?.name ?? team.name,
        Area: team.area,
        Handoffs: counts[index * STEPS.length + stepIndex] ?? 1,
      })),
    ),
  view: {
    viewName: 'Team handoffs',
    viewType: 'graph-chart',
    propBindings: {
      sourceProp: 'note.From',
      targetProp: 'note.To',
      valueProp: 'note.Handoffs',
      categoryProp: 'note.Area',
    },
    literalOptions: {
      showLegend: true,
      echartsOption: JSON.stringify(CIRCULAR_OPTION, null, 2),
    },
  },
})
