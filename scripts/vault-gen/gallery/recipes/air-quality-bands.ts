import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const START_DAY = Temporal.PlainDate.from('2025-01-06')
const WEEK_COUNT = 24
const AQI_BASELINE = [
  34, 46, 61, 83, 97, 118, 137, 153, 174, 192, 211, 236, 268, 294, 319, 286, 247, 219, 187, 161,
  129, 104, 76, 48,
] as const
// The series reads its x and y values from the Bases-injected `bases` dataset.
const AIR_QUALITY_OPTION = `dataset:
  - id: bases
    dimensions: [note.Week, note.AQI]
tooltip:
  trigger: axis
grid:
  left: 64
  right: 195
  top: 58
  bottom: 82
xAxis:
  type: time
  name: Week starting
  nameLocation: middle
  nameGap: 34
  axisLabel: { hideOverlap: true }
yAxis:
  type: value
  name: Air quality index
  min: 0
  max: 350
  splitNumber: 7
visualMap:
  type: piecewise
  dimension: 1
  orient: vertical
  right: 4
  top: 52
  pieces:
    - { gt: 0, lte: 50, label: Good (0–50), color: '#22977c' }
    - { gt: 50, lte: 100, label: Moderate (51–100), color: '#25909b' }
    - { gt: 100, lte: 150, label: Sensitive (101–150), color: '#3a83ad' }
    - { gt: 150, lte: 200, label: High (151–200), color: '#6372bc' }
    - { gt: 200, lte: 300, label: Very high (201–300), color: '#865cac' }
    - { gt: 300, label: Hazardous (301+), color: '#a7477c' }
  outOfRange: { color: '#666' }
dataZoom:
  - { type: inside, xAxisIndex: 0 }
  - { type: slider, xAxisIndex: 0, bottom: 10, height: 20, showDetail: false }
series:
  - name: Weekly air quality index
    type: line
    datasetId: bases
    showSymbol: true
    symbolSize: 7
    lineStyle: { width: 3 }
    encode: { x: note.Week, y: note.AQI, tooltip: [note.Week, note.AQI] }
    markLine:
      silent: true
      symbol: none
      lineStyle: { color: '#858585', type: dashed, width: 1 }
      data:
        - { yAxis: 50, name: Good limit }
        - { yAxis: 100, name: Moderate limit }
        - { yAxis: 150, name: Sensitive groups limit }
        - { yAxis: 200, name: Unhealthy limit }
        - { yAxis: 300, name: Very unhealthy limit }`

export const airQualityBands = defineGalleryRecipe<readonly number[]>({
  id: 'air-quality-bands',
  sourceIds: ['line-aqi'],
  categories: ['line', 'dataZoom'],
  description: 'Weekly air quality values with severity bands, matching limit lines, and zoom.',
  notePrefix: 'Air',
  arbitrary: fc.array(fc.integer({ min: -12, max: 12 }), {
    minLength: WEEK_COUNT,
    maxLength: WEEK_COUNT,
  }),
  toRows: changes =>
    R.zip(R.range(0, WEEK_COUNT), changes).map(([index, change]) => ({
      Week: START_DAY.add({ weeks: index }),
      AQI: Math.max(1, (AQI_BASELINE[index] ?? 1) + change),
    })),
  view: {
    viewName: 'Air quality bands',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: AIR_QUALITY_OPTION },
  },
})
