import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const REQUEST_TYPES = ['Access', 'Facilities', 'Operations', 'Support'] as const
const LEVEL_OPTIONS = {
  series: [
    {
      emphasis: { focus: 'adjacency' },
      levels: ['#0072b2', '#ba661b', '#008c70', '#b95991'].map((color, depth) => ({
        depth,
        itemStyle: { color },
        lineStyle: { color: 'source', opacity: 0.95 },
      })),
      label: { color: '#fff', backgroundColor: '#26334a', borderRadius: 3, padding: 3 },
      lineStyle: { curveness: 0.5 },
    },
  ],
}

export const workRequestsByStage = defineGalleryRecipe<readonly number[]>({
  id: 'work-requests-by-stage',
  sourceIds: ['sankey-levels'],
  categories: ['sankey'],
  description: 'Work request flow through four stages, with a distinct node style for each stage.',
  notePrefix: 'Request',
  arbitrary: fc.array(fc.integer({ min: 10, max: 36 }), {
    minLength: REQUEST_TYPES.length,
    maxLength: REQUEST_TYPES.length,
  }),
  toRows: flows =>
    R.zip(REQUEST_TYPES, flows).flatMap(([type, amount]) => {
      const team = type === 'Access' || type === 'Support' ? 'Help desk' : 'Site team'
      const escalated = Math.ceil(amount / 4)
      return [
        { Source: type, Target: team, Requests: amount },
        { Source: team, Target: 'Routine', Requests: amount - escalated },
        { Source: team, Target: 'Escalated', Requests: escalated },
        { Source: 'Routine', Target: 'Closed', Requests: amount - escalated },
        { Source: 'Escalated', Target: 'Reviewed', Requests: escalated },
      ]
    }),
  view: {
    viewName: 'Work requests by stage',
    viewType: 'sankey-chart',
    propBindings: {
      xAxisProp: 'note.Source',
      yAxisProp: 'note.Target',
      valueProp: 'note.Requests',
    },
    literalOptions: { echartsOption: JSON.stringify(LEVEL_OPTIONS, null, 2) },
  },
})
