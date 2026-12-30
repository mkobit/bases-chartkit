import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'

interface AirQualityOptionLike {
  readonly visualMap?: readonly {
    readonly type?: string
    readonly pieces?: readonly { readonly gt?: number; readonly lte?: number }[]
  }[]
  readonly dataZoom?: readonly { readonly type?: string }[]
  readonly series?: readonly {
    readonly name?: string
    readonly type?: string
    readonly datasetId?: string
    readonly data?: readonly unknown[]
    readonly markLine?: { readonly data?: readonly { readonly yAxis?: number }[] }
  }[]
}

async function setDataZoomRange(
  page: Parameters<typeof evaluateObsidian>[0],
  range: { readonly start: number; readonly end: number },
): Promise<void> {
  await evaluateObsidian(
    page,
    (app, args) => {
      interface ChartLike {
        readonly chart: {
          readonly dispatchAction: (payload: {
            readonly type: 'dataZoom'
            readonly start: number
            readonly end: number
          }) => void
        } | null
      }

      const isChartView = (value: unknown): value is ChartLike =>
        value !== null &&
        typeof value === 'object' &&
        'getChartOption' in value &&
        typeof value.getChartOption === 'function' &&
        'chart' in value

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
        return Object.values(value).reduce<ChartLike | undefined>(
          (found, child) => found ?? findChartView(child, depth + 1, nextVisited),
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
        throw new Error('expected the Air quality bands chart')
      }
      chart.dispatchAction({ type: 'dataZoom', start: args.start, end: args.end })
    },
    range,
  )
}

test.describe('gallery recipe: air quality bands', () => {
  test('matches visual bands to limit lines and zooms the Bases data', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, {
      path: 'gallery/air-quality-bands/air-quality-bands.base',
      viewName: 'Air quality bands',
    })

    const option = asOptionLike<AirQualityOptionLike>(await getChartOption(page))
    const visualMap = option?.visualMap?.[0]
    expect(visualMap?.type).toBe('piecewise')
    expect(visualMap?.pieces?.map(({ lte }) => lte)).toEqual([50, 100, 150, 200, 300, undefined])
    expect(visualMap?.pieces?.at(-1)?.gt).toBe(300)
    expect(option?.dataZoom?.map(({ type }) => type)).toEqual(['inside', 'slider'])

    const series = option?.series?.[0]
    expect(series?.name).toBe('Weekly air quality index')
    expect(series?.type).toBe('line')
    expect(series?.datasetId).toBe('bases')
    expect(series?.data).toBeUndefined()
    const limits = series?.markLine?.data?.map(({ yAxis }) => yAxis)
    expect(limits).toEqual([50, 100, 150, 200, 300])
    expect(visualMap?.pieces?.slice(0, -1).map(({ lte }) => lte)).toEqual(limits)

    const initialCount = await getSeriesDataCount(page, { seriesIndex: 0 })
    expect(initialCount).toBe(24)
    await setDataZoomRange(page, { start: 50, end: 100 })
    await expect
      .poll(() => getSeriesDataCount(page, { seriesIndex: 0 }), { timeout: 5_000 })
      .toBeLessThan(initialCount)
  })
})
