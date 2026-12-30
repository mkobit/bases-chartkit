import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const BIKES = [
  { name: 'City bike', values: [82, 45, 91, 38, 74] },
  { name: 'Road bike', values: [48, 96, 52, 61, 43] },
  { name: 'Mountain bike', values: [63, 58, 70, 94, 55] },
  { name: 'Cargo bike', values: [71, 34, 88, 47, 97] },
] as const
const METRICS = ['Comfort', 'Speed', 'Safety', 'Terrain', 'Load'] as const

const SINGLE_SELECT_OPTION = {
  // The legend shows one bike at a time. Click a name to change the bike.
  legend: { selectedMode: 'single' },
}

export const bikeComparison = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'bike-comparison',
  sourceIds: ['radar-aqi'],
  categories: ['radar'],
  description: 'Test scores for four bikes. The legend shows one bike at a time.',
  notePrefix: 'Bike',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -4, max: 3 }), {
      minLength: METRICS.length,
      maxLength: METRICS.length,
    }),
    { minLength: BIKES.length, maxLength: BIKES.length },
  ),
  toRows: changes =>
    R.zip(BIKES, changes).map(([bike, bikeChanges]) => ({
      Bike: bike.name,
      ...R.mapToObj([...METRICS.entries()], ([index, metric]) => [
        metric,
        (bike.values[index] ?? 0) + (bikeChanges[index] ?? 0),
      ]),
    })),
  view: {
    viewName: 'Bike comparison',
    viewType: 'radar-chart',
    propBindings: {
      xAxisProp: 'note.Bike',
      metricProps: METRICS.map(metric => `note.${metric}`).join(', '),
    },
    literalOptions: {
      showLegend: true,
      shape: 'circle',
      areaStyle: true,
      echartsOption: JSON.stringify(SINGLE_SELECT_OPTION, null, 2),
    },
  },
})
