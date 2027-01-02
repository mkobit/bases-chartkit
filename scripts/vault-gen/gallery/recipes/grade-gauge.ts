import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MODULES = [
  'Foundations',
  'Typography',
  'Color systems',
  'Grid layout',
  'Motion basics',
  'Accessibility',
  'Prototyping',
  'Data charts',
  'User testing',
  'Design tokens',
  'Systems review',
  'Final capstone',
] as const

const BASE_SCORES = [72, 68, 84, 79, 62, 91, 75, 88, 70, 82, 77, 86] as const

const GRADE_GAUGE_OPTION = toYamlOption({
  title: {
    text: 'Course quality score',
    subtext: 'Bands: D (0–25) · C (25–50) · B (50–75) · A (75–100)',
    left: 'center',
    bottom: 8,
    textStyle: { fontSize: 15 },
    subtextStyle: { fontSize: 11 },
  },
  // The entry has no `type`, so it styles the gauge series and keeps note aggregation.
  series: {
    startAngle: 180,
    endAngle: 0,
    center: ['50%', '72%'],
    radius: '92%',
    splitNumber: 4,
    axisLine: {
      lineStyle: {
        width: 12,
        color: [
          [0.25, '#d1495b'],
          [0.5, '#edae49'],
          [0.75, '#4c956c'],
          [1, '#2f6db5'],
        ],
      },
    },
    pointer: {
      length: '55%',
      width: 5,
      offsetCenter: [0, '-12%'],
      itemStyle: { color: 'auto' },
    },
    axisTick: { length: 6, lineStyle: { color: 'auto', width: 1.5 } },
    splitLine: { length: 12, lineStyle: { color: 'auto', width: 3 } },
    axisLabel: { distance: -36, fontSize: 12 },
    detail: {
      fontSize: 28,
      offsetCenter: [0, '-20%'],
      valueAnimation: true,
      formatter: '{value}',
      color: 'inherit',
    },
  },
})

export const gradeGauge = defineGalleryRecipe<readonly number[]>({
  id: 'grade-gauge',
  sourceIds: ['gauge-grade'],
  categories: ['gauge'],
  description:
    'A half-circle gauge showing the average course score across four colored grade bands.',
  notePrefix: 'Module',
  arbitrary: fc.array(fc.integer({ min: -5, max: 5 }), {
    minLength: MODULES.length,
    maxLength: MODULES.length,
  }),
  toRows: changes =>
    R.zip(MODULES, changes).map(([moduleName, change], index) => ({
      Module: moduleName,
      Score: Math.max(0, Math.min(100, (BASE_SCORES[index] ?? 75) + change)),
    })),
  view: {
    viewName: 'Grade gauge',
    viewType: 'gauge-chart',
    propBindings: { yAxisProp: 'note.Score' },
    literalOptions: {
      aggregation: 'avg',
      minVal: 0,
      maxVal: 100,
      echartsOption: GRADE_GAUGE_OPTION,
    },
  },
})
