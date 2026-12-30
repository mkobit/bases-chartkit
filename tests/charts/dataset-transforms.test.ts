import { beforeAll, describe, expect, mock, test } from 'bun:test'
import * as echarts from 'echarts'
import type { DefaultLabelFormatterCallbackParams } from 'echarts'
import * as fc from 'fast-check'
import * as R from 'remeda'
import { isRecord } from '../../src/charts/transformers/bases-values'
import { DATASET_TRANSFORMS } from '../../src/charts/transforms/dataset-transforms'
import { formatErrorMessage } from '../../src/views/error-message'

type Row = Readonly<Record<string, unknown>>

beforeAll(() => {
  DATASET_TRANSFORMS.forEach(transform => {
    echarts.registerTransform(transform)
  })
})

/** Draws one label for each transformed row and returns the rows that ECharts gives to the labels. */
function transformRows(source: readonly Row[], type: string, config: Row): readonly Row[] {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 300, height: 200 })
  const formatter = mock((_: DefaultLabelFormatterCallbackParams) => '')
  try {
    chart.setOption({
      animation: false,
      dataset: [
        {
          id: 'bases',
          dimensions: ['note.X', 'note.Y', 'note.Group'],
          source: source.map(row => ({ ...row })),
        },
        { id: 'result', fromDatasetId: 'bases', transform: { type, config } },
      ],
      series: { type: 'funnel', datasetId: 'result', label: { formatter } },
    })
  } finally {
    chart.dispose()
  }
  return R.pipe(
    formatter.mock.calls,
    R.map(([params]) => params),
    R.uniqueBy(params => params.dataIndex),
    R.sortBy(params => params.dataIndex),
    R.map(({ value }): Row => (isRecord(value) ? value : {})),
  )
}

function toPoints(rows: readonly Row[]): readonly (readonly [number, number])[] {
  return rows.map(row => [Number(row['note.X']), Number(row['note.Y'])])
}

const X_AND_Y = { x: 'note.X', y: 'note.Y' }

const DAY_MS = 86_400_000
// 2026-01-01T00:00:00Z
const FIRST_DAY_MS = 1_767_225_600_000

const distinctX = fc.uniqueArray(fc.integer({ min: 1, max: 60 }), { minLength: 4, maxLength: 20 })
const factor = fc.integer({ min: -20, max: 20 })

describe('chartkit:regression', () => {
  const curves = {
    linear: (a: number, b: number) => (x: number) => a + b * x,
    polynomial: (a: number, b: number) => (x: number) => a + b * x + 0.5 * x ** 2,
    exponential: (a: number, b: number) => (x: number) =>
      (Math.abs(a) + 1) * Math.exp((b / 200) * x),
    logarithmic: (a: number, b: number) => (x: number) => a + b * Math.log(x),
  }

  test.each(R.entries(curves))('finds the curve of data on a %s curve', (method, toCurve) => {
    fc.assert(
      fc.property(distinctX, factor, factor, (xValues, a, b) => {
        const curve = toCurve(a, b)
        const source = xValues.map(x => ({ 'note.X': x, 'note.Y': curve(x) }))
        const points = toPoints(
          transformRows(source, 'chartkit:regression', { ...X_AND_Y, method }),
        )

        expect(points.map(([x]) => x)).toEqual(R.sortBy(xValues, R.identity()))
        points.forEach(([x, y]) => {
          expect(Math.abs(y - curve(x))).toBeLessThan(1e-6 * Math.max(1, Math.abs(curve(x))))
        })
      }),
      { numRuns: 25 },
    )
  })

  test('fits a polynomial to dates', () => {
    const source = R.range(0, 30).map(day => ({
      'note.X': FIRST_DAY_MS + day * DAY_MS,
      'note.Y': 5 + day - 0.1 * day ** 2,
    }))

    const points = toPoints(
      transformRows(source, 'chartkit:regression', { ...X_AND_Y, method: 'polynomial', order: 3 }),
    )

    expect(points).toHaveLength(30)
    points.forEach(([, y], day) => {
      expect(y).toBeCloseTo(5 + day - 0.1 * day ** 2, 6)
    })
  })

  test('puts the formula on the last point only', () => {
    const source = [1, 2, 3].map(x => ({ 'note.X': x, 'note.Y': 2 * x - 1 }))

    const rows = transformRows(source, 'chartkit:regression', X_AND_Y)

    expect(rows.map(row => row['Formula'])).toEqual(['', '', 'y = 2x - 1'])
  })

  test('ignores notes without a number', () => {
    const source = [
      { 'note.X': 1, 'note.Y': 1 },
      { 'note.X': 2, 'note.Y': null },
      { 'note.X': 'soon', 'note.Y': 50 },
      { 'note.X': 3, 'note.Y': 3 },
    ]

    const [first, last, ...others] = toPoints(transformRows(source, 'chartkit:regression', X_AND_Y))

    expect(others).toEqual([])
    expect(first?.[1]).toBeCloseTo(1)
    expect(last?.[1]).toBeCloseTo(3)
  })

  test('returns no line for one different x value', () => {
    const source = [1, 2, 3].map(y => ({ 'note.X': 4, 'note.Y': y }))

    expect(transformRows(source, 'chartkit:regression', X_AND_Y)).toEqual([])
  })
})

describe('chartkit:histogram', () => {
  test('counts each value in the bin that contains it', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: -500, max: 500 }), { minLength: 1 }), tenths => {
        const values = tenths.map(value => value / 10)
        const bins = transformRows(
          values.map(value => ({ 'note.X': value })),
          'chartkit:histogram',
          { value: 'note.X' },
        )

        bins.forEach(bin => {
          const inBin = values.filter(
            value => value >= Number(bin['Start']) && value < Number(bin['End']),
          )
          expect(bin['Count']).toBe(inBin.length)
        })
        expect(R.sumBy(bins, bin => Number(bin['Count']))).toBe(values.length)
        R.zip(bins, bins.slice(1)).forEach(([bin, next]) => {
          expect(next['Start']).toBe(bin['End'])
        })
      }),
      { numRuns: 50 },
    )
  })

  test('uses the given bin width', () => {
    const source = [0, 4, 5, 12].map(value => ({ 'note.X': value }))

    const bins = transformRows(source, 'chartkit:histogram', { value: 'note.X', binWidth: 5 })

    expect(bins.map(bin => [bin['Range'], bin['Count']])).toEqual([
      ['0–5', 2],
      ['5–10', 1],
      ['10–15', 1],
    ])
  })
})

describe('chartkit:histogram limits', () => {
  test('adds empty bins up to the limits', () => {
    const source = [12, 14].map(value => ({ 'note.X': value }))

    const bins = transformRows(source, 'chartkit:histogram', {
      value: 'note.X',
      binWidth: 5,
      min: 0,
      max: 20,
    })

    expect(bins.map(bin => [bin['Range'], bin['Count']])).toEqual([
      ['0–5', 0],
      ['5–10', 0],
      ['10–15', 2],
      ['15–20', 0],
    ])
  })
})

describe('chartkit:hexbin', () => {
  test('counts each note in the cell that contains it', () => {
    const size = { width: 2, height: 4 }
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            'note.X': fc.integer({ min: -30, max: 30 }),
            'note.Y': fc.integer({ min: -30, max: 30 }),
          }),
          { minLength: 1 },
        ),
        source => {
          const cells = transformRows(source, 'chartkit:hexbin', { ...X_AND_Y, ...size })

          expect(R.sumBy(cells, cell => Number(cell['Count']))).toBe(source.length)
          source.forEach(note => {
            const isInCell = toPoints(cells).some(([x, y]) => {
              const dx = Math.abs(note['note.X'] - x) / size.width
              const dy = Math.abs(note['note.Y'] - y) / size.height
              return dx <= 0.5 + 1e-9 && dy <= 0.5 - dx / 2 + 1e-9
            })
            expect(isInCell).toBe(true)
          })
        },
      ),
      { numRuns: 50 },
    )
  })
})

describe('chartkit:clusters', () => {
  const source = [
    { 'note.X': 90, 'note.Y': 9000, '_file': 'a.md' },
    { 'note.X': 10, 'note.Y': 1000, '_file': 'b.md' },
    { 'note.X': 92, 'note.Y': 9100, '_file': 'c.md' },
    { 'note.X': 12, 'note.Y': 1100, '_file': 'd.md' },
    { 'note.X': 11, 'note.Y': 9050, '_file': 'e.md' },
    { 'note.X': 11, 'note.Y': null, '_file': 'f.md' },
  ]

  test('gives notes that are near each other the same cluster', () => {
    const rows = transformRows(source, 'chartkit:clusters', {
      values: ['note.X', 'note.Y'],
      count: 3,
    })
    const clusterOf = R.mapToObj(rows, row => [String(row['_file']), row['Cluster']])

    expect(clusterOf['a.md']).toBe(clusterOf['c.md'])
    expect(clusterOf['b.md']).toBe(clusterOf['d.md'])
    expect(R.unique(R.values(clusterOf)).toSorted()).toEqual([1, 2, 3])
  })

  test('keeps the note of each row and removes rows without a number', () => {
    const rows = transformRows(source, 'chartkit:clusters', {
      values: ['note.X', 'note.Y'],
      count: 2,
    })

    expect(rows.map(row => row['_file'])).toEqual(['a.md', 'b.md', 'c.md', 'd.md', 'e.md'])
  })

  test('does not make more clusters than there are different notes', () => {
    const rows = transformRows(
      [1, 1, 2].map(x => ({ 'note.X': x })),
      'chartkit:clusters',
      { values: ['note.X'], count: 5 },
    )

    expect(rows.map(row => row['Cluster'])).toEqual([1, 1, 2])
  })
})

describe('chartkit:aggregate', () => {
  test('calculates each column for each group', () => {
    const source = [
      { 'note.Group': 'Tea', 'note.X': 1 },
      { 'note.Group': 'Coffee', 'note.X': 10 },
      { 'note.Group': 'Tea', 'note.X': 2 },
      { 'note.Group': 'Tea', 'note.X': 6 },
      { 'note.Group': 'Tea', 'note.X': null },
      { 'note.Group': null, 'note.X': 99 },
    ]

    const rows = transformRows(source, 'chartkit:aggregate', {
      groupBy: 'note.Group',
      columns: [
        { name: 'Average', value: 'note.X', method: 'average' },
        { name: 'Low', value: 'note.X', method: 'Q1' },
        { name: 'Middle', value: 'note.X', method: 'median' },
        { name: 'High', value: 'note.X', method: 'max' },
        { name: 'Total', value: 'note.X', method: 'sum' },
        { name: 'Notes', method: 'count' },
      ],
    })

    expect(rows).toEqual([
      {
        'note.Group': 'Tea',
        'Average': 3,
        'Low': 1.5,
        'Middle': 2,
        'High': 6,
        'Total': 9,
        'Notes': 4,
      },
      {
        'note.Group': 'Coffee',
        'Average': 10,
        'Low': 10,
        'Middle': 10,
        'High': 10,
        'Total': 10,
        'Notes': 1,
      },
    ])
  })
})

describe('configuration errors', () => {
  test.each([
    ['chartkit:regression', { x: 'note.X', y: 'note.Missing' }, 'no property "note.Missing"'],
    ['chartkit:histogram', { value: 'note.X', binWidth: 0 }, 'binWidth'],
    ['chartkit:clusters', { values: ['note.X'] }, 'count'],
    ['chartkit:aggregate', { groupBy: 'note.X', columns: [] }, 'columns'],
  ])('%s tells the user which setting is not correct', (type, config, expected) => {
    const readError = (): string => {
      try {
        transformRows([{ 'note.X': 1 }], type, config)
        return ''
      } catch (error: unknown) {
        return formatErrorMessage(error, 'unknown')
      }
    }

    expect(readError()).toContain(expected)
  })
})
