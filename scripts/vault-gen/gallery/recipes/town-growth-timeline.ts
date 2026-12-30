import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const YEARS = R.range(2018, 2026)
const TOWNS = [
  { name: 'Ashford', income: 24, health: 68, people: 42, growth: 1.09 },
  { name: 'Brookdale', income: 41, health: 77, people: 96, growth: 1.03 },
  { name: 'Clearwater', income: 32, health: 74, people: 18, growth: 1.06 },
  { name: 'Dunmore', income: 18, health: 63, people: 61, growth: 1.11 },
  { name: 'Eastwick', income: 52, health: 81, people: 34, growth: 1.02 },
  { name: 'Foxhollow', income: 28, health: 70, people: 127, growth: 1.05 },
] as const

// Each timeline step gives the series the notes of one year.
const TOWN_GROWTH_OPTION = toYamlOption({
  timeline: {
    axisType: 'category',
    data: YEARS.map(String),
    currentIndex: YEARS.length - 1,
    playInterval: 1200,
    left: 48,
    right: 48,
    bottom: 8,
  },
  dataset: filterDatasets('note.Year', YEARS),
  tooltip: { trigger: 'item' },
  grid: { left: 60, right: 32, top: 44, bottom: 116 },
  xAxis: {
    type: 'value',
    name: 'Income (thousand $)',
    nameLocation: 'middle',
    nameGap: 28,
    min: 10,
    max: 70,
  },
  yAxis: { type: 'value', name: 'Life expectancy (years)', min: 60, max: 90 },
  visualMap: {
    show: false,
    dimension: 'note.People',
    min: 0,
    max: 160,
    inRange: { symbolSize: [12, 72] },
  },
  series: [
    {
      type: 'scatter',
      name: 'Town',
      colorBy: 'data',
      itemStyle: { opacity: 0.8 },
      label: { show: true, position: 'top', formatter: '{@note.Town}' },
      encode: {
        x: 'note.Income',
        y: 'note.LifeExpectancy',
        itemName: 'note.Town',
        tooltip: ['note.Income', 'note.LifeExpectancy', 'note.People'],
      },
    },
  ],
  options: YEARS.map(year => ({ series: [{ datasetId: toDatasetId(year) }] })),
})

export const townGrowthTimeline = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'town-growth-timeline',
  sourceIds: ['scatter-life-expectancy-timeline'],
  categories: ['scatter'],
  description: 'Income, life expectancy, and population of six towns, with a year timeline.',
  notePrefix: 'Town',
  arbitrary: fc.array(
    fc.array(fc.integer({ min: -10, max: 10 }), {
      minLength: TOWNS.length,
      maxLength: TOWNS.length,
    }),
    { minLength: YEARS.length, maxLength: YEARS.length },
  ),
  toRows: changes =>
    R.zip(YEARS, changes).flatMap(([year, yearChanges], yearIndex) =>
      TOWNS.map((town, index) => ({
        Year: year,
        Town: town.name,
        Income: Math.round(town.income * town.growth ** yearIndex + (yearChanges[index] ?? 0) / 8),
        LifeExpectancy:
          Math.round(
            (town.health + yearIndex * (town.growth - 1) * 12 + (yearChanges[index] ?? 0) / 20) *
              10,
          ) / 10,
        People: Math.round(town.people * (1 + yearIndex / 60)),
      })),
    ),
  view: {
    viewName: 'Town growth timeline',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TOWN_GROWTH_OPTION },
  },
})
