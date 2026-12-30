import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const FOODS = ['Coffee', 'Fruit', 'Sugar', 'Fish', 'Alcohol', 'Nuts', 'Bread'] as const
const EFFECTS = ['Energy', 'Sleep', 'Focus', 'Mood', 'Calm'] as const

// Color shows the direction and size shows the strength of each link. The size
// uses a formula, because a scale from -1 to 1 cannot be small at zero.
const CORRELATION_POINTS_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'item' },
  matrix: {
    left: 24,
    right: 24,
    top: 24,
    bottom: 80,
    x: { data: FOODS },
    y: { data: EFFECTS },
  },
  visualMap: [
    {
      type: 'continuous',
      dimension: 'note.Link',
      min: -1,
      max: 1,
      orient: 'horizontal',
      left: 'center',
      bottom: 12,
      calculable: true,
      inRange: { color: ['#2166ac', '#a9a9a9', '#b2182b'] },
    },
    {
      type: 'continuous',
      show: false,
      dimension: 'formula.Strength',
      min: 0,
      max: 1,
      inRange: { symbolSize: [6, 50] },
    },
  ],
  series: [
    {
      type: 'scatter',
      name: 'Link',
      datasetId: 'bases',
      coordinateSystem: 'matrix',
      encode: {
        x: 'note.Food',
        y: 'note.Effect',
        tooltip: ['note.Food', 'note.Effect', 'note.Link'],
      },
    },
  ],
})

export const foodAndMood = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'food-and-mood',
  sourceIds: ['matrix-correlation-scatter'],
  categories: ['matrix', 'scatter'],
  description: 'Links between food and mood. Color shows the direction, size shows the strength.',
  notePrefix: 'Food',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -95, max: 95 }), {
      minLength: EFFECTS.length,
      maxLength: EFFECTS.length,
    }),
    { minLength: FOODS.length, maxLength: FOODS.length },
  ),
  toRows: links =>
    R.zip(FOODS, links).flatMap(([food, foodLinks]) =>
      EFFECTS.map((effect, index) => ({
        Food: food,
        Effect: effect,
        Link: (foodLinks[index] ?? 0) / 100,
      })),
    ),
  view: {
    viewName: 'Food and mood',
    viewType: 'echarts',
    propBindings: {},
    formulas: { Strength: 'Link.abs()' },
    literalOptions: { echartsOption: CORRELATION_POINTS_OPTION },
  },
})
