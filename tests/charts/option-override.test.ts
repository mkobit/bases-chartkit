import { describe, it, expect } from 'bun:test'
import { applyOptionOverride } from '../../src/charts/option-override'
import type { EChartsOption } from 'echarts'

describe('applyOptionOverride', () => {
  const baseOption: EChartsOption = {
    title: {
      text: 'Original Title',
    },
    grid: {
      left: 20,
      right: 20,
    },
    series: [
      {
        type: 'bar',
        data: [1, 2, 3],
      },
    ],
  }

  it('should return null option if option is null', () => {
    expect(applyOptionOverride(null, '{"title":{"text":"Override"}}')).toEqual({
      option: null,
      error: null,
    })
    expect(applyOptionOverride(null, undefined)).toEqual({
      option: null,
      error: null,
    })
    const invalidResult = applyOptionOverride(null, '{ invalid json')
    expect(invalidResult.option).toBeNull()
    expect(invalidResult.error?.kind).toBe('invalid_json')
  })

  it('should return option unmodified with no error if override is empty, whitespace, null, or undefined', () => {
    expect(applyOptionOverride(baseOption, undefined)).toEqual({
      option: baseOption,
      error: null,
    })
    expect(applyOptionOverride(baseOption, null)).toEqual({
      option: baseOption,
      error: null,
    })
    expect(applyOptionOverride(baseOption, '')).toEqual({
      option: baseOption,
      error: null,
    })
    expect(applyOptionOverride(baseOption, '   \n\t  ')).toEqual({
      option: baseOption,
      error: null,
    })
  })

  it('should merge valid JSON string override deeply into option with no error', () => {
    const override = JSON.stringify({
      title: {
        text: 'Overridden Title',
      },
      grid: {
        top: 50,
      },
    })

    const result = applyOptionOverride(baseOption, override)
    expect(result).toEqual({
      option: {
        title: {
          text: 'Overridden Title',
        },
        grid: {
          left: 20,
          right: 20,
          top: 50,
        },
        series: [
          {
            type: 'bar',
            data: [1, 2, 3],
          },
        ],
      },
      error: null,
    })
  })

  it('should merge direct record object override deeply into option with no error', () => {
    const override = {
      tooltip: {
        show: true,
      },
    }

    const result = applyOptionOverride(baseOption, override)
    expect(result).toEqual({
      option: {
        ...baseOption,
        tooltip: {
          show: true,
        },
      },
      error: null,
    })
  })

  it('should return option unmodified and a non_object error for non-object JSON values', () => {
    expect(applyOptionOverride(baseOption, '123')).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, '"just a string"')).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, 'true')).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, 'null')).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, '[1, 2, 3]')).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
  })

  it('should return option unmodified and a non_object error for non-record direct values', () => {
    expect(applyOptionOverride(baseOption, [1, 2, 3])).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, 123)).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
    expect(applyOptionOverride(baseOption, true)).toEqual({
      option: baseOption,
      error: { kind: 'non_object' },
    })
  })

  it('should return option unmodified and an invalid_json error on malformed JSON without throwing', () => {
    const first = applyOptionOverride(baseOption, '{ invalid json')
    expect(first.option).toEqual(baseOption)
    expect(first.error?.kind).toBe('invalid_json')
    if (first.error?.kind === 'invalid_json') {
      expect(first.error.message.length).toBeGreaterThan(0)
    }

    const second = applyOptionOverride(baseOption, '{"title":')
    expect(second.option).toEqual(baseOption)
    expect(second.error?.kind).toBe('invalid_json')
    if (second.error?.kind === 'invalid_json') {
      expect(second.error.message.length).toBeGreaterThan(0)
    }
  })
})
