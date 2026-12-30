import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const CITIES = [
  { name: 'Lakeview', base: 52 },
  { name: 'Ironbridge', base: 128 },
  { name: 'Seaport', base: 81 },
] as const
const DAYS = R.range(1, 19)

// Position, size, and lightness show three different values of each note.
const CITY_AIR_OPTION = toYamlOption({
  dataset: filterDatasets(
    'note.City',
    CITIES.map(city => city.name),
  ),
  legend: { top: 8 },
  tooltip: { trigger: 'item' },
  grid: { left: 60, right: 168, top: 64, bottom: 52 },
  xAxis: { type: 'value', name: 'Day', nameLocation: 'middle', nameGap: 30, min: 0, max: 19 },
  yAxis: { type: 'value', name: 'Air quality index', scale: true },
  visualMap: [
    {
      dimension: 'note.Dust',
      text: ['Dust (µg/m³)'],
      min: 0,
      max: 150,
      right: 12,
      top: 40,
      itemHeight: 110,
      calculable: true,
      inRange: { symbolSize: [8, 52] },
    },
    {
      dimension: 'note.Sulfur',
      text: ['Sulfur (µg/m³)'],
      min: 0,
      max: 50,
      right: 12,
      bottom: 24,
      itemHeight: 110,
      calculable: true,
      inRange: { colorLightness: [0.75, 0.4] },
    },
  ],
  series: CITIES.map(city => ({
    type: 'scatter',
    name: city.name,
    datasetId: toDatasetId(city.name),
    itemStyle: { opacity: 0.8 },
    encode: {
      x: 'note.Day',
      y: 'note.AQI',
      tooltip: ['note.Day', 'note.AQI', 'note.Dust', 'note.Sulfur'],
    },
  })),
})

export const airQualityByCity = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'air-quality-by-city',
  sourceIds: ['scatter-aqi-color'],
  categories: ['scatter'],
  description: 'Air quality in three cities. Size shows dust and lightness shows sulfur.',
  notePrefix: 'City',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -100, max: 100 }), {
      minLength: 3 * CITIES.length,
      maxLength: 3 * CITIES.length,
    }),
    { minLength: DAYS.length, maxLength: DAYS.length },
  ),
  toRows: changes =>
    R.zip(DAYS, changes).flatMap(([day, dayChanges]) =>
      CITIES.map((city, index) => {
        const change = (offset: number): number => (dayChanges[3 * index + offset] ?? 0) / 100
        const aqi = city.base * (1 + 0.45 * change(0))
        return {
          City: city.name,
          Day: day,
          AQI: Math.round(aqi),
          Dust: Math.round(aqi * (0.68 + 0.15 * change(1))),
          Sulfur: Math.round(6 + aqi * (0.16 + 0.07 * change(2))),
        }
      }),
    ),
  view: {
    viewName: 'Air quality by city',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: CITY_AIR_OPTION },
  },
})
