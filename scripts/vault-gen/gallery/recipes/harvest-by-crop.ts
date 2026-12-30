import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const YEARS = ['2022', '2023', '2024', '2025'] as const
const CROPS = [
  { name: 'Tomatoes', base: 64 },
  { name: 'Beans', base: 41 },
  { name: 'Squash', base: 53 },
  { name: 'Carrots', base: 36 },
] as const

const LABEL_OPTION = {
  // The entry has no `type`, so it changes every series and keeps the data.
  series: {
    barGap: 0,
    label: {
      show: true,
      position: 'insideBottom',
      distance: 14,
      rotate: 90,
      align: 'left',
      verticalAlign: 'middle',
      formatter: '{@y} kg  {a}',
      color: '#ffffff',
      textBorderColor: '#1c1c1c',
      textBorderWidth: 2,
      fontSize: 13,
    },
    emphasis: { focus: 'series' },
  },
}

export const harvestByCrop = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'harvest-by-crop',
  sourceIds: ['bar-label-rotation'],
  categories: ['bar', 'rich'],
  description: 'Grouped harvest bars, with a vertical label for the value and crop in each bar.',
  notePrefix: 'Harvest',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -12, max: 20 }), {
      minLength: CROPS.length,
      maxLength: CROPS.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([year, yearChanges]) =>
      CROPS.map((crop, index) => ({
        Season: `Season ${year}`,
        Crop: crop.name,
        Harvest: crop.base + (yearChanges[index] ?? 0),
      })),
    ),
  view: {
    viewName: 'Harvest by crop',
    viewType: 'bar-chart',
    propBindings: {
      xAxisProp: 'note.Season',
      yAxisProp: 'note.Harvest',
      seriesProp: 'note.Crop',
    },
    literalOptions: {
      showLegend: true,
      xAxisLabel: 'Season',
      yAxisLabel: 'Harvest (kg)',
      echartsOption: JSON.stringify(LABEL_OPTION, null, 2),
    },
  },
})
