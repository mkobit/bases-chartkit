import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const SPECIES = [
  { name: 'Birch', height: 13, trunk: 19, slope: 1.1 },
  { name: 'Oak', height: 18, trunk: 46, slope: 2.4 },
] as const
const TREES = R.range(0, 22)

const RANGE_OPTION = {
  xAxis: { scale: true, nameLocation: 'middle', nameGap: 30 },
  yAxis: { scale: true },
  toolbox: { right: 72, top: 28, feature: { brush: { type: ['rect', 'polygon', 'clear'] } } },
  brush: {},
  // The entry has no `type`, so it changes every series and keeps the data.
  series: {
    emphasis: { focus: 'series' },
    markArea: {
      silent: true,
      itemStyle: { color: 'transparent', borderWidth: 1, borderType: 'dashed' },
      data: [
        [
          { xAxis: 'min', yAxis: 'min' },
          { xAxis: 'max', yAxis: 'max' },
        ],
      ],
    },
    markLine: {
      symbol: 'none',
      lineStyle: { type: 'solid' },
      data: [{ type: 'average', name: 'Average trunk' }],
    },
  },
}

export const treeHeightAndTrunk = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'tree-height-and-trunk',
  sourceIds: ['scatter-weight'],
  categories: ['scatter'],
  description: 'Two tree species, with a box for the range and a line for the average of each.',
  notePrefix: 'Tree',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), {
      minLength: 2 * SPECIES.length,
      maxLength: 2 * SPECIES.length,
    }),
    { minLength: TREES.length, maxLength: TREES.length },
  ),
  toRows: changes =>
    changes.flatMap(treeChanges =>
      SPECIES.map((species, index) => {
        const height = (treeChanges[2 * index] ?? 0) / 22
        return {
          Species: species.name,
          Height: Math.round((species.height + height) * 10) / 10,
          Trunk: Math.round(
            species.trunk + species.slope * height + (treeChanges[2 * index + 1] ?? 0) / 18,
          ),
        }
      }),
    ),
  view: {
    viewName: 'Tree height and trunk',
    viewType: 'scatter-chart',
    propBindings: {
      xAxisProp: 'note.Height',
      yAxisProp: 'note.Trunk',
      seriesProp: 'note.Species',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Height (m)',
      yAxisLabel: 'Trunk (cm)',
      echartsOption: JSON.stringify(RANGE_OPTION, null, 2),
    },
  },
})
