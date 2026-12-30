import * as fc from 'fast-check'
import { defineGalleryRecipe } from '../recipe'

const TASKS = [
  'Review access request',
  'Repair meeting room display',
  'Update onboarding guide',
  'Replace shared printer',
  'Audit project permissions',
  'Prepare release checklist',
  'Fix conference room audio',
  'Organize support queue',
  'Refresh service dashboard',
  'Document backup process',
  'Test account recovery',
  'Plan workspace move',
] as const

const TASKS_BY_EFFORT_AND_SCORE_OPTION = `dataset:
  - id: bases
grid: { containLabel: true, left: 36, right: 38, top: 58, bottom: 92 }
tooltip:
  trigger: item
xAxis:
  type: value
  name: Effort points
  nameLocation: middle
  nameGap: 30
  min: 0
yAxis:
  type: category
  name: Work task
visualMap:
  type: continuous
  min: 20
  max: 95
  dimension: note.Score
  orient: horizontal
  left: center
  bottom: 8
  text: ['Higher score', 'Lower score']
  inRange:
    color: ['#619ab8', '#347caf', '#226ca7']
series:
  - type: bar
    datasetId: bases
    encode:
      x: note.Effort
      y: note.Task
      tooltip: [note.Effort, note.Score]`

export const tasksByEffortAndScore = defineGalleryRecipe<readonly number[]>({
  id: 'tasks-by-effort-and-score',
  sourceIds: ['dataset-encode0'],
  categories: ['dataset', 'bar'],
  description:
    'Task effort controls horizontal bar length, while the score controls its continuous blue color.',
  notePrefix: 'Task',
  arbitrary: fc.array(fc.integer({ min: 2, max: 20 }), {
    minLength: TASKS.length,
    maxLength: TASKS.length,
  }),
  toRows: efforts =>
    TASKS.map((task, index) => ({
      Task: task,
      Effort: efforts[index] ?? 2,
      Score: 30 + ((index * 17 + 11) % 61),
    })),
  view: {
    viewName: 'Tasks by effort and score',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TASKS_BY_EFFORT_AND_SCORE_OPTION },
  },
})
