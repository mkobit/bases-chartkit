import { expect, test } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'

interface CorrelationRowLike {
  readonly 'note.HabitX'?: unknown
  readonly 'note.HabitY'?: unknown
  readonly 'note.Correlation'?: unknown
}

interface MatrixOptionLike {
  readonly dataset?: readonly { readonly source?: readonly CorrelationRowLike[] }[]
  readonly matrix?: readonly {
    readonly x?: { readonly data?: readonly unknown[] }
    readonly y?: { readonly data?: readonly unknown[] }
  }[]
  readonly visualMap?: readonly {
    readonly type?: string
    readonly min?: number
    readonly max?: number
    readonly dimension?: string
  }[]
  readonly series?: readonly {
    readonly type?: string
    readonly coordinateSystem?: string
    readonly encode?: {
      readonly x?: string
      readonly y?: string
      readonly value?: string
    }
  }[]
}

interface RenderedCell {
  readonly x: unknown
  readonly y: unknown
  readonly value: unknown
  readonly color: string | null
}

const VIEW = {
  path: 'gallery/habit-correlation/habit-correlation.base',
  viewName: 'Habit correlation',
}
const HABITS = ['Sleep', 'Movement', 'Reading', 'Planning', 'Hydration', 'Focus'] as const

test.describe('gallery recipe: habit correlation', () => {
  test('renders the note-backed triangular cells on a zero-centered color scale', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    await expect
      .poll(async () => {
        const option = asOptionLike<MatrixOptionLike>(await getChartOption(page))
        return option?.dataset?.[0]?.source?.length ?? 0
      })
      .toBe(21)

    const option = asOptionLike<MatrixOptionLike>(await getChartOption(page))
    const source = option?.dataset?.[0]?.source ?? []
    const matrix = option?.matrix?.[0]
    const series = option?.series?.[0]
    const visualMap = option?.visualMap?.[0]
    expect(matrix?.x?.data).toEqual(HABITS)
    expect(matrix?.y?.data).toEqual(HABITS)
    expect(visualMap).toMatchObject({
      type: 'continuous',
      min: -1,
      max: 1,
      dimension: 'note.Correlation',
    })
    expect(series).toMatchObject({
      type: 'heatmap',
      coordinateSystem: 'matrix',
      encode: {
        x: 'note.HabitX',
        y: 'note.HabitY',
        value: 'note.Correlation',
      },
    })
    expect(await getSeriesDataCount(page, { seriesIndex: 0 })).toBe(21)

    const renderedCells = await evaluateObsidian(page, app => {
      interface SeriesDataLike {
        readonly count: () => number
        readonly get: (dimension: string, index: number) => unknown
        readonly getItemVisual: (index: number, key: string) => unknown
      }
      interface SeriesModelLike {
        readonly getData: () => SeriesDataLike
      }
      interface ChartLike {
        readonly chart: {
          readonly getModel: () => {
            readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
          }
        } | null
      }

      const isChartView = (value: unknown): value is ChartLike =>
        value !== null &&
        typeof value === 'object' &&
        'getChartOption' in value &&
        typeof value.getChartOption === 'function' &&
        'chart' in value &&
        value.chart !== undefined

      const findChartView = (
        value: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(value)) {
          return undefined
        }
        if (isChartView(value)) {
          return value
        }
        const nextVisited = [...visited, value]
        const values: readonly unknown[] = Object.values(value)
        return values.reduce<ChartLike | undefined>(
          (found, child) => found ?? findChartView(child, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]
      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )
      const data = chartView?.chart?.getModel().getSeriesByIndex(0)?.getData()
      return data
        ? Array.from({ length: data.count() }, (_, index): RenderedCell => {
            const style: unknown = data.getItemVisual(index, 'style')
            const fill =
              style !== null && typeof style === 'object' && 'fill' in style ? style.fill : null
            return {
              x: data.get('note.HabitX', index),
              y: data.get('note.HabitY', index),
              value: data.get('note.Correlation', index),
              color: typeof fill === 'string' ? fill : null,
            }
          })
        : []
    })

    const expectedCells = source.map(row => ({
      x: HABITS.findIndex(habit => habit === row['note.HabitX']),
      y: HABITS.findIndex(habit => habit === row['note.HabitY']),
      value: row['note.Correlation'],
    }))
    expect(renderedCells.map(({ x, y, value }) => ({ x, y, value }))).toEqual(expectedCells)
    expect(source[1]?.['note.Correlation']).toBe(0)
    expect(renderedCells[0]?.color).toBe('rgba(178,24,43,1)')
    expect(renderedCells[1]?.color).toBe('rgba(247,247,247,1)')
  })
})
