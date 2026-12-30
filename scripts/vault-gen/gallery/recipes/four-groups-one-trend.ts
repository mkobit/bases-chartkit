import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// Anscombe's quartet: four groups with the same mean, variance, and trend line.
const X_VALUES = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5] as const
const GROUPS = [
  {
    name: 'Group 1',
    x: X_VALUES,
    y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68],
  },
  {
    name: 'Group 2',
    x: X_VALUES,
    y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74],
  },
  {
    name: 'Group 3',
    x: X_VALUES,
    y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73],
  },
  {
    name: 'Group 4',
    x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8],
    y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89],
  },
] as const

const QUARTET_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.Group',
    GROUPS.map(group => group.name),
  ),
  tooltip: { trigger: 'item' },
  title: GROUPS.map((group, index) => ({
    text: group.name,
    left: index % 2 === 0 ? '27%' : '76%',
    top: index < 2 ? '1%' : '50%',
    textAlign: 'center',
    textStyle: { fontSize: 14 },
  })),
  grid: GROUPS.map((_, index) => ({
    left: index % 2 === 0 ? '6%' : '55%',
    top: index < 2 ? '9%' : '58%',
    width: '41%',
    height: '34%',
  })),
  xAxis: GROUPS.map((_, index) => ({ type: 'value', gridIndex: index, min: 0, max: 20 })),
  yAxis: GROUPS.map((_, index) => ({ type: 'value', gridIndex: index, min: 0, max: 15 })),
  series: GROUPS.map((group, index) => ({
    type: 'scatter',
    name: group.name,
    datasetId: toDatasetId(group.name),
    xAxisIndex: index,
    yAxisIndex: index,
    encode: { x: 'note.X', y: 'note.Y', tooltip: ['note.X', 'note.Y'] },
    markLine: {
      silent: true,
      symbol: 'none',
      lineStyle: { type: 'solid' },
      label: { position: 'insideEndTop', formatter: 'y = 0.5x + 3' },
      data: [[{ coord: [0, 3] }, { coord: [20, 13] }]],
    },
  })),
})

export const fourGroupsOneTrend = defineGalleryRecipe<null>({
  id: 'four-groups-one-trend',
  sourceIds: ['scatter-anscombe-quartet'],
  categories: ['scatter'],
  description: 'Four groups have the same trend line, but very different points.',
  notePrefix: 'Point',
  arbitrary: fc.constant(null),
  toRows: () =>
    GROUPS.flatMap(group =>
      R.zip(group.x, group.y).map(([x, y]) => ({ Group: group.name, X: x, Y: y })),
    ),
  view: {
    viewName: 'Four groups, one trend',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: QUARTET_OPTION },
  },
})
