import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  hoverChartDataPointAndGetTooltip,
  openBasesView,
} from './helpers/evaluate'

interface StackedBarOptionLike {
  readonly xAxis?: readonly { readonly type?: string }[]
  readonly yAxis?: readonly { readonly type?: string; readonly data?: readonly string[] }[]
  readonly series?: readonly {
    readonly name?: string
    readonly type?: string
    readonly stack?: string
  }[]
}

interface BarLayout {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

interface SeriesStackGeometry {
  readonly name: string
  readonly bars: readonly BarLayout[]
}

interface StackGeometrySnapshot {
  readonly zeroX: number
  readonly series: readonly SeriesStackGeometry[]
}

const VIEW = {
  path: 'gallery/scheduled-hours/scheduled-hours.base',
  viewName: 'Changes to scheduled hours',
}

test.describe('gallery recipe: scheduled hours', () => {
  test('stacks positive and negative hours horizontally starting from zero', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const tooltip = await hoverChartDataPointAndGetTooltip(page, {
      seriesIndex: 0,
      dataIndex: 0,
    })
    for (const text of ['2025-W01', 'Added shifts', 'Overtime', 'Time off', 'Reassigned']) {
      expect(tooltip).toContain(text)
    }

    const option = asOptionLike<StackedBarOptionLike>(await getChartOption(page))
    expect(option?.xAxis?.[0]?.type).toBe('value')
    expect(option?.yAxis?.[0]?.type).toBe('category')
    expect(option?.yAxis?.[0]?.data?.length).toBe(10)
    expect(option?.series?.map(({ name, type, stack }) => [name, type, stack])).toEqual([
      ['Added shifts', 'bar', 'total'],
      ['Overtime', 'bar', 'total'],
      ['Time off', 'bar', 'total'],
      ['Reassigned', 'bar', 'total'],
    ])

    const geometry = await evaluateObsidian(page, (app): StackGeometrySnapshot | null => {
      interface SeriesDataLike {
        readonly count: () => number
        readonly getItemLayout: (idx: number) => unknown
      }
      interface SeriesModelLike {
        readonly name?: string
        readonly getData: () => SeriesDataLike
      }
      interface EChartsModelLike {
        readonly getSeriesCount: () => number
        readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
      }
      interface ChartLike {
        readonly chart: {
          readonly getModel: () => EChartsModelLike
          readonly convertToPixel: (
            finder: { readonly xAxisIndex: number },
            value: number,
          ) => unknown
        } | null
      }

      const isBarLayout = (value: unknown): value is BarLayout => {
        if (value === null || typeof value !== 'object') {
          return false
        }
        return (
          'x' in value &&
          typeof value.x === 'number' &&
          'y' in value &&
          typeof value.y === 'number' &&
          'width' in value &&
          typeof value.width === 'number' &&
          'height' in value &&
          typeof value.height === 'number'
        )
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        const values: readonly unknown[] = Object.values(obj)
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]
      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )
      const chart = chartView?.chart
      if (!chart) {
        return null
      }

      const zeroX = chart.convertToPixel({ xAxisIndex: 0 }, 0)
      if (typeof zeroX !== 'number' || Number.isNaN(zeroX)) {
        return null
      }

      const model = chart.getModel()
      const seriesCount = model.getSeriesCount()
      const series = Array.from({ length: seriesCount }, (_, seriesIndex) => {
        const seriesModel = model.getSeriesByIndex(seriesIndex)
        const seriesData = seriesModel?.getData()
        const count = seriesData?.count() ?? 0
        const bars = Array.from({ length: count }, (_, dataIndex) =>
          seriesData?.getItemLayout(dataIndex),
        ).filter(isBarLayout)
        return {
          name: seriesModel?.name ?? '',
          bars,
        }
      })

      return { zeroX, series }
    })

    expect(geometry).not.toBeNull()
    if (!geometry) {
      throw new Error('expected stack geometry from the live chart')
    }

    const [addedShifts, overtime, timeOff, reassigned] = geometry.series
    if (!addedShifts || !overtime || !timeOff || !reassigned) {
      throw new Error('expected four stacked bar series')
    }

    expect(addedShifts.bars.length).toBe(10)
    expect(overtime.bars.length).toBe(10)
    expect(timeOff.bars.length).toBe(10)
    expect(reassigned.bars.length).toBe(10)

    for (const [index, added] of addedShifts.bars.entries()) {
      const extra = overtime.bars[index]
      const leave = timeOff.bars[index]
      const moved = reassigned.bars[index]
      if (!extra || !leave || !moved) {
        throw new Error(`missing stacked bar geometry at category index ${index}`)
      }

      // Positive stack starts at zero and grows right.
      expect(added.x).toBeCloseTo(geometry.zeroX, 0)
      expect(added.width).toBeGreaterThan(0)
      expect(extra.x).toBeCloseTo(added.x + added.width, 0)
      expect(extra.width).toBeGreaterThan(0)

      // Negative stack starts at zero and grows left.
      expect(leave.x).toBeCloseTo(geometry.zeroX, 0)
      expect(leave.width).toBeLessThan(0)
      expect(moved.x).toBeCloseTo(leave.x + leave.width, 0)
      expect(moved.width).toBeLessThan(0)
    }
  })
})
