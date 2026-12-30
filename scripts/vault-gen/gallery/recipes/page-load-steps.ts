import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const STEPS = [
  { name: 'Load page', start: 0, end: 780, depth: 0 },
  { name: 'Request', start: 0, end: 260, depth: 1 },
  { name: 'Scripts', start: 265, end: 560, depth: 1 },
  { name: 'Render', start: 565, end: 775, depth: 1 },
  { name: 'DNS', start: 0, end: 45, depth: 2 },
  { name: 'Connect', start: 48, end: 120, depth: 2 },
  { name: 'Download', start: 123, end: 255, depth: 2 },
  { name: 'Parse', start: 268, end: 370, depth: 2 },
  { name: 'Run', start: 374, end: 555, depth: 2 },
  { name: 'Layout', start: 568, end: 660, depth: 2 },
  { name: 'Paint', start: 664, end: 770, depth: 2 },
  { name: 'Init', start: 378, end: 440, depth: 3 },
  { name: 'Fetch data', start: 446, end: 548, depth: 3 },
  { name: 'Text', start: 570, end: 622, depth: 3 },
  { name: 'Images', start: 668, end: 762, depth: 3 },
] as const

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  grid: { top: 20, right: 30, bottom: 60, left: 30 },
  xAxis: { type: 'value', name: 'Time (ms)', nameLocation: 'middle', nameGap: 28, max: 800 },
  yAxis: { type: 'value', inverse: true, min: 0, max: 4, show: false },
  visualMap: {
    type: 'piecewise',
    show: false,
    dimension: 'note.Depth',
    pieces: [
      { value: 0, color: '#9c3d1f' },
      { value: 1, color: '#c2571f' },
      { value: 2, color: '#c97b1a' },
      { value: 3, color: '#a98a1e' },
    ],
  },
  series: [
    {
      type: 'custom',
      name: 'Steps',
      datasetId: 'bases',
      renderItem: 'chartkit:rect',
      itemPayload: { radius: 2 },
      encode: {
        x: ['note.Start', 'note.End'],
        y: ['note.Depth', 'formula.Bottom'],
        text: 'note.Step',
        itemName: 'note.Step',
        tooltip: ['note.Start', 'note.End'],
      },
    },
  ],
})

export const pageLoadSteps = defineGalleryRecipe<readonly number[]>({
  id: 'page-load-steps',
  sourceIds: ['flame-graph'],
  categories: ['custom'],
  description: 'A flame graph: each block shows one step, and the steps below it are parts of it.',
  notePrefix: 'Step',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: STEPS.length,
    maxLength: STEPS.length,
  }),
  toRows: changes =>
    R.zip(STEPS, changes).map(([step, change]) => ({
      Step: step.name,
      Start: step.start,
      End: step.end + (step.depth === 3 ? Math.round(change / 25) : 0),
      Depth: step.depth,
    })),
  view: {
    viewName: 'Page load steps',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Bottom: 'Depth + 0.94' },
    literalOptions: { echartsOption: OPTION },
  },
})
