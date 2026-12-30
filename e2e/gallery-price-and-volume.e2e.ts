import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
  waitForChartDataPoint,
} from './helpers/evaluate'

type Page = Parameters<typeof getChartOption>[0]

interface PriceVolumeOptionLike {
  readonly grid?: readonly unknown[]
  readonly series?: readonly {
    readonly name?: string
    readonly type?: string
    readonly xAxisIndex?: number
    readonly yAxisIndex?: number
  }[]
}

interface AxisDateRange {
  readonly min: number
  readonly max: number
  readonly firstDate: string
  readonly lastDate: string
}

interface CanvasRect {
  readonly left: number
  readonly right: number
  readonly bottom: number
  readonly width: number
}

const VIEW = {
  path: 'gallery/price-and-volume/price-and-volume.base',
  viewName: 'Price and trade volume',
}

async function drag(
  page: Page,
  from: { readonly x: number; readonly y: number },
  toX: number,
): Promise<void> {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(toX, from.y, { steps: 10 })
  await page.mouse.up()
}

const readCanvasRect = (page: Page): Promise<CanvasRect> =>
  evaluateObsidian(page, () => {
    const rect = document.querySelector('.bases-echarts canvas')?.getBoundingClientRect()
    return {
      left: rect?.left ?? 0,
      right: rect?.right ?? 0,
      bottom: rect?.bottom ?? 0,
      width: rect?.width ?? 0,
    }
  })

const readGridDateRanges = (page: Page): Promise<readonly [AxisDateRange, AxisDateRange] | null> =>
  evaluateObsidian(page, app => {
    interface ScaleLike {
      readonly getExtent: () => readonly [number, number]
      readonly getLabel: (tick: { readonly value: number }) => string
    }
    interface AxisComponentLike {
      readonly axis?: { readonly scale?: ScaleLike }
    }
    interface EChartsModelLike {
      readonly getComponent: (mainType: string, index: number) => AxisComponentLike | undefined
    }
    interface ChartLike {
      readonly chart: { readonly getModel: () => EChartsModelLike } | null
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
    const model = chartView?.chart?.getModel()
    if (!model) {
      return null
    }

    const readRange = (axisIndex: number): AxisDateRange | null => {
      const scale = model.getComponent('xAxis', axisIndex)?.axis?.scale
      if (!scale) {
        return null
      }
      const [min, max] = scale.getExtent()
      return {
        min,
        max,
        firstDate: scale.getLabel({ value: min }),
        lastDate: scale.getLabel({ value: max }),
      }
    }

    const priceRange = readRange(0)
    const volumeRange = readRange(1)
    if (!priceRange || !volumeRange) {
      return null
    }
    return [priceRange, volumeRange]
  })

test.describe('gallery recipe: price and trade volume', () => {
  test('zooming the slider changes the date range of both price and volume grids', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)
    await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 0 })

    const option = asOptionLike<PriceVolumeOptionLike>(await getChartOption(page))
    expect(option?.grid?.length).toBe(2)
    expect(
      option?.series?.map(({ name, type, xAxisIndex, yAxisIndex }) => [
        name,
        type,
        xAxisIndex,
        yAxisIndex,
      ]),
    ).toEqual([
      ['Price', 'candlestick', 0, 0],
      ['Volume', 'bar', 1, 1],
    ])

    const before = await readGridDateRanges(page)
    if (!before) {
      throw new Error('expected date ranges for both grids before zooming')
    }
    expect(before[0]).toEqual(before[1])
    expect(before[0].firstDate).toMatch(/^2025-\d{2}-\d{2}$/)
    expect(before[0].lastDate).toMatch(/^2025-\d{2}-\d{2}$/)

    const beforePriceCount = await getSeriesDataCount(page, { seriesIndex: 0 })
    const beforeVolumeCount = await getSeriesDataCount(page, { seriesIndex: 1 })
    expect(beforePriceCount).toBe(beforeVolumeCount)

    // The slider spans left: 64 to right: 24, height: 24, bottom: 12, starting
    // at 40%. Dragging across the track from 40% to 10% triggers a brush zoom
    // on both grids to an earlier date window (shorter than the initial 40%-100%).
    const canvas = await readCanvasRect(page)
    const trackLeft = canvas.left + 64
    const trackWidth = canvas.width - 88
    const sliderY = canvas.bottom - 24
    await drag(page, { x: trackLeft + trackWidth * 0.4, y: sliderY }, trackLeft + trackWidth * 0.1)

    await expect
      .poll(
        async () => {
          const ranges = await readGridDateRanges(page)
          return ranges ? ranges[0].min : before[0].min
        },
        { timeout: 5_000 },
      )
      .toBeLessThan(before[0].min)

    const after = await readGridDateRanges(page)
    if (!after) {
      throw new Error('expected date ranges for both grids after zooming')
    }
    expect(after[0]).toEqual(after[1])
    expect(after[0].firstDate < before[0].firstDate).toBe(true)
    expect(after[1].firstDate < before[1].firstDate).toBe(true)
    expect(after[0].lastDate < before[0].lastDate).toBe(true)
    expect(after[1].lastDate < before[1].lastDate).toBe(true)

    const afterPriceCount = await getSeriesDataCount(page, { seriesIndex: 0 })
    const afterVolumeCount = await getSeriesDataCount(page, { seriesIndex: 1 })
    expect(afterPriceCount).toBeGreaterThan(0)
    expect(afterPriceCount).not.toBe(beforePriceCount)
    expect(afterVolumeCount).toBe(afterPriceCount)
  })
})
