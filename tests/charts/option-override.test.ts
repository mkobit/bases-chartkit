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

  describe('series overrides', () => {
    const generated: EChartsOption = {
      dataset: [{ source: [{ x: 'a', y: 1 }] }],
      series: [
        { type: 'line', name: 'Cost', encode: { x: 'x', y: 'y' }, lineStyle: { width: 2 } },
        { type: 'line', name: 'Budget', data: [4, 5] },
      ],
    }
    const seriesAfter = (series: unknown): unknown =>
      applyOptionOverride(generated, { series }).option?.series

    it('adds options by position and keeps the generated data', () => {
      const markLine = { data: [{ type: 'average' }] }
      expect(seriesAfter([{ markLine, lineStyle: { color: 'red' } }])).toEqual([
        {
          type: 'line',
          name: 'Cost',
          encode: { x: 'x', y: 'y' },
          lineStyle: { width: 2, color: 'red' },
          markLine,
        },
        { type: 'line', name: 'Budget', data: [4, 5] },
      ])
    })

    it('matches a named entry by name, and ignores a name that is not in the chart', () => {
      expect(
        seriesAfter([
          { name: 'Budget', smooth: true },
          { name: 'Gone', smooth: true },
        ]),
      ).toEqual([
        { type: 'line', name: 'Cost', encode: { x: 'x', y: 'y' }, lineStyle: { width: 2 } },
        { type: 'line', name: 'Budget', data: [4, 5], smooth: true },
      ])
    })

    it('never adds a series for an entry past the last generated series', () => {
      expect(seriesAfter([{}, {}, { smooth: true }])).toEqual(generated.series)
    })

    it('applies a single object without a type to every series', () => {
      expect(seriesAfter({ smooth: true })).toMatchObject([
        { name: 'Cost', smooth: true, encode: { x: 'x', y: 'y' } },
        { name: 'Budget', smooth: true, data: [4, 5] },
      ])
    })

    it('replaces the generated series when every entry has a type', () => {
      const replacement = [{ type: 'bar', encode: { x: 'x', y: 'y' } }]
      expect(seriesAfter(replacement)).toEqual(replacement)
      expect(seriesAfter({ type: 'bar', data: [9] })).toEqual({ type: 'bar', data: [9] })
      expect(seriesAfter([])).toEqual([])
    })

    it('gives the same result for a JSON string and does not change the generated option', () => {
      const before = structuredClone(generated)
      const override = { series: [{ smooth: true }] }
      expect(applyOptionOverride(generated, JSON.stringify(override))).toEqual(
        applyOptionOverride(generated, override),
      )
      expect(generated).toEqual(before)
    })
  })
})
