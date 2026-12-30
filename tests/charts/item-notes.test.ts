import { describe, expect, it } from 'bun:test'
import { extractTargetFilePaths } from '../../src/charts/interactivity'
import { transformDataToChartOption } from '../../src/charts/transformer'
import type { ChartType } from '../../src/charts/transformers/base'
import { isRecord } from '../../src/charts/transformers/bases-values'

type ChartOptions = Parameters<typeof transformDataToChartOption>[4]

/** `beta` has two rows, `skipped` has no numbers, and the largest value is last. */
const ROWS = [
  { file: { path: 'skipped.md' }, name: 'skipped', day: '2024-01-04', amount: 'none', end: 'none' },
  { file: { path: 'beta-1.md' }, name: 'beta', day: '2024-01-03', amount: 10, end: 3 },
  { file: { path: 'alpha.md' }, name: 'alpha', day: '2024-01-01', amount: 40, end: 5 },
  { file: { path: 'beta-2.md' }, name: 'beta', day: '2024-01-02', amount: 60, end: 4 },
]
const BETA = ['beta-1.md', 'beta-2.md']

function asList(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : value === undefined ? [] : [value]
}

/** Lists the notes of each item that has notes, in the order of the chart. */
function itemNotes(
  type: ChartType,
  options: ChartOptions = {},
  xProp = 'name',
): readonly (readonly string[])[] {
  const option = transformDataToChartOption(ROWS, xProp, 'amount', type, options)
  const datasets = asList(option.dataset)
  return asList(option.series)
    .filter(isRecord)
    .flatMap(series => {
      const dataset = datasets[Number(series['datasetIndex'] ?? 0)]
      return asList(series['data'] ?? (isRecord(dataset) ? dataset['source'] : undefined))
    })
    .map((data, dataIndex) => extractTargetFilePaths({ data, dataIndex }, ROWS))
    .filter(paths => paths.length > 0)
}

describe('notes of chart items', () => {
  it.each(['pie', 'rose'] as const)('gives a %s slice the notes of its category', type => {
    expect(itemNotes(type)).toEqual([['skipped.md'], BETA, ['alpha.md']])
  })

  it('gives a funnel stage the notes of its category after the sort', () => {
    expect(itemNotes('funnel')).toEqual([BETA, ['alpha.md'], ['skipped.md']])
  })

  it('gives a box only the notes with a value', () => {
    expect(itemNotes('boxplot')).toEqual([BETA, ['alpha.md']])
  })

  it('gives a histogram bin the notes with a value in its limits', () => {
    expect(itemNotes('histogram', { binCount: 2 })).toEqual([
      ['beta-1.md'],
      ['alpha.md', 'beta-2.md'],
    ])
  })

  it('gives a pareto bar and its line point the note of the row after the sort', () => {
    const sorted = [['beta-2.md'], ['alpha.md'], ['beta-1.md']]
    expect(itemNotes('pareto')).toEqual([...sorted, ...sorted])
  })

  it('gives a waterfall bar the note of its row when an earlier row has no value', () => {
    // The increase and decrease series each have one item for each bar.
    const bars = [['beta-1.md'], ['alpha.md'], ['beta-2.md']]
    expect(itemNotes('waterfall')).toEqual([...bars, ...bars])
  })

  it('gives a calendar day the note of its row after the sort by date', () => {
    expect(itemNotes('calendar', { valueProp: 'amount' }, 'day')).toEqual([
      ['alpha.md'],
      ['beta-2.md'],
      ['beta-1.md'],
      ['skipped.md'],
    ])
  })

  it.each([
    ['sum', ['beta-1.md', 'alpha.md', 'beta-2.md']],
    ['avg', ['beta-1.md', 'alpha.md', 'beta-2.md']],
    ['min', ['beta-1.md']],
    ['max', ['beta-2.md']],
    ['last', ['beta-2.md']],
  ] as const)('gives a gauge the notes that make its %s', (aggregation, expected) => {
    expect(itemNotes('gauge', { aggregation })).toEqual([expected])
  })

  it('gives a line segment the note of its row when an earlier row has no coordinates', () => {
    expect(itemNotes('lines', { x2Prop: 'end', y2Prop: 'end' }, 'amount')).toEqual([
      ['beta-1.md'],
      ['alpha.md'],
      ['beta-2.md'],
    ])
  })

  it('gives a parallel line the note of its row in each series', () => {
    expect(itemNotes('parallel', { seriesProp: 'name' }, 'amount,end')).toEqual([
      ['skipped.md'],
      ['beta-1.md'],
      ['beta-2.md'],
      ['alpha.md'],
    ])
  })

  it('gives a radar shape the notes of its series or of its row', () => {
    expect(itemNotes('radar', { seriesProp: 'name' }, 'day')).toEqual([
      ['skipped.md'],
      BETA,
      ['alpha.md'],
    ])
    expect(itemNotes('radar', { metricProps: ['amount', 'end'] })).toEqual([
      ['skipped.md'],
      ['beta-1.md'],
      ['alpha.md'],
      ['beta-2.md'],
    ])
  })

  it('gives a map region the note of its row', () => {
    const options = { mapName: 'world', regionProp: 'name', valueProp: 'amount' }
    expect(itemNotes('map', options)).toEqual([
      ['skipped.md'],
      ['beta-1.md'],
      ['alpha.md'],
      ['beta-2.md'],
    ])
  })

  it.each(['treemap', 'sunburst'] as const)(
    'gives a %s leaf the notes of all rows with its path',
    type => {
      expect(itemNotes(type)).toEqual([['skipped.md'], BETA, ['alpha.md']])
    },
  )

  it('gives a theme river band no note, because a band shows many dates', () => {
    expect(itemNotes('themeRiver', { valueProp: 'amount', themeProp: 'name' }, 'day')).toEqual([])
  })
})
