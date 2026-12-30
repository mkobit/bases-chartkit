import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const STYLES = [
  { distance: 5, pace: 4.7, spread: 1.4 },
  { distance: 10, pace: 6.1, spread: 2 },
  { distance: 19, pace: 5.6, spread: 2.6 },
] as const
const RUNS = R.range(0, 18)

// The notes do not contain a group. The transform finds the groups, and each
// series shows one of them.
const CLUSTER_OPTION = toYamlOption({
  dataset: [
    { id: 'bases' },
    {
      id: 'clusters',
      fromDatasetId: 'bases',
      transform: {
        type: 'chartkit:clusters',
        config: { values: ['note.Distance', 'note.Pace'], count: STYLES.length },
      },
    },
    ...STYLES.map((_, index) => ({
      id: `cluster-${index + 1}`,
      fromDatasetId: 'clusters',
      transform: { type: 'filter', config: { 'dimension': 'Cluster', '=': index + 1 } },
    })),
  ],
  legend: { bottom: 4 },
  tooltip: { trigger: 'item' },
  grid: { top: 40, right: 40, bottom: 80, left: 64 },
  xAxis: { type: 'value', name: 'Distance (km)', nameLocation: 'middle', nameGap: 28 },
  yAxis: {
    type: 'value',
    name: 'Pace (min/km)',
    nameLocation: 'middle',
    nameGap: 40,
    scale: true,
    inverse: true,
  },
  series: STYLES.map((_, index) => ({
    type: 'scatter',
    name: `Group ${index + 1}`,
    datasetId: `cluster-${index + 1}`,
    symbolSize: 12,
    encode: { x: 'note.Distance', y: 'note.Pace' },
  })),
})

export const runningStyles = defineGalleryRecipe<readonly (readonly [number, number])[]>({
  id: 'running-styles',
  sourceIds: ['scatter-clustering'],
  categories: ['scatter'],
  description: 'The view finds three groups of runs from the distance and the pace.',
  notePrefix: 'Run',
  arbitrary: fc.array(
    fc.tuple(fc.integer({ min: -100, max: 100 }), fc.integer({ min: -100, max: 100 })),
    { minLength: RUNS.length * STYLES.length, maxLength: RUNS.length * STYLES.length },
  ),
  toRows: changes =>
    changes.map(([distance, pace], index) => {
      const style = STYLES[index % STYLES.length] ?? STYLES[0]
      return {
        Distance: Math.round((style.distance + (style.spread * distance) / 100) * 10) / 10,
        Pace: Math.round((style.pace + (0.45 * pace) / 100) * 100) / 100,
      }
    }),
  view: {
    viewName: 'Running styles',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: CLUSTER_OPTION },
  },
})
