import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

// Original curved peak silhouette and simple marker arrow icon.
const PEAK_PATH = 'path://M0,10 C0,10 5.5,10 10,0 C14.5,10 20,10 20,10 Z'
const MARKER_ICON = 'path://M12,2 L20,10 L15,10 L15,20 L9,20 L9,10 L4,10 Z'

const MODES = [
  { name: 'Walk', speed: 5 },
  { name: 'Jog', speed: 10 },
  { name: 'Skate', speed: 14 },
  { name: 'Scooter', speed: 20 },
  { name: 'City bike', speed: 18 },
  { name: 'Road bike', speed: 32 },
  { name: 'Ferry', speed: 38 },
  { name: 'Tram', speed: 46 },
  { name: 'Regional bus', speed: 64 },
  { name: 'Express train', speed: 112 },
] as const

const TRAVEL_SPEED_OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  tooltip: { trigger: 'axis', axisPointer: { type: 'none' } },
  grid: { left: 48, right: 24, top: 44, bottom: 52 },
  xAxis: {
    type: 'category',
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { interval: 0, rotate: 20 },
  },
  yAxis: {
    type: 'value',
    name: 'km/h',
    splitLine: { lineStyle: { type: 'dashed' } },
  },
  color: ['#e06a4e'],
  series: [
    {
      name: 'Speed peak',
      type: 'pictorialBar',
      datasetId: 'bases',
      barCategoryGap: '-60%',
      symbol: PEAK_PATH,
      itemStyle: { opacity: 0.6 },
      emphasis: { itemStyle: { opacity: 1 } },
      encode: { x: 'note.Mode', y: 'note.SpeedKmh', tooltip: 'note.SpeedKmh' },
      z: 10,
    },
    {
      name: 'Marker',
      type: 'pictorialBar',
      datasetId: 'bases',
      symbol: MARKER_ICON,
      symbolPosition: 'end',
      symbolSize: [14, 14],
      symbolOffset: [0, -10],
      silent: true,
      itemStyle: { color: '#2b6cb0' },
      label: { show: true, position: 'top', distance: 12, formatter: '{@note.SpeedKmh}' },
      encode: { x: 'note.Mode', y: 'note.SpeedKmh' },
      z: 12,
    },
  ],
})

export const travelSpeed = defineGalleryRecipe<readonly number[]>({
  id: 'travel-speed',
  sourceIds: ['pictorialBar-velocity'],
  categories: ['pictorialBar'],
  description:
    'Typical travel speeds drawn as curved pictorial peaks with an arrow marker above each peak.',
  notePrefix: 'Speed',
  arbitrary: fc.array(fc.integer({ min: -2, max: 2 }), {
    minLength: MODES.length,
    maxLength: MODES.length,
  }),
  toRows: changes =>
    R.zip(MODES, changes).map(([mode, change]) => ({
      Mode: mode.name,
      SpeedKmh: Math.max(2, mode.speed + change),
    })),
  view: {
    viewName: 'Travel speed peaks',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TRAVEL_SPEED_OPTION },
  },
})
