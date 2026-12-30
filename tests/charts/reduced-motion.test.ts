import { describe, expect, it } from 'bun:test'
import type { EChartsOption } from 'echarts'
import { respectMotionPreference } from '../../src/charts/reduced-motion'

function windowWith(reduceMotion: boolean) {
  return {
    ownerDocument: {
      defaultView: {
        matchMedia: (query: string) => ({
          matches: reduceMotion && query === '(prefers-reduced-motion: reduce)',
        }),
      },
    },
  }
}

describe('respectMotionPreference', () => {
  const option: EChartsOption = {
    title: { text: 'Sales' },
    series: [
      { type: 'bar', data: [1, 2] },
      { type: 'effectScatter', data: [[1, 2]] },
      { type: 'graph', layout: 'force', force: { repulsion: 100, layoutAnimation: true } },
    ],
  }

  it('keeps the option when the system does not reduce motion', () => {
    expect(respectMotionPreference(option, windowWith(false))).toEqual(option)
  })

  it('stops animations, ripples, and layout movement, and keeps other options', () => {
    expect(respectMotionPreference(option, windowWith(true))).toMatchObject({
      animation: false,
      title: { text: 'Sales' },
      series: [
        { type: 'bar', data: [1, 2], animation: false },
        { type: 'effectScatter', data: [[1, 2]], showEffectOn: 'emphasis' },
        { type: 'graph', force: { repulsion: 100, layoutAnimation: false } },
      ],
    })
  })

  it('accepts one series that is not in a list', () => {
    const single: EChartsOption = { series: { type: 'line', data: [3] } }
    expect(respectMotionPreference(single, windowWith(true))).toMatchObject({
      series: [{ type: 'line', data: [3], animation: false }],
    })
  })

  it('keeps the option when the window has no media queries', () => {
    expect(respectMotionPreference(option, {})).toEqual(option)
  })
})
