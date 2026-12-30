import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'

interface LegendOptionLike {
  readonly type?: string
  readonly orient?: string
  readonly right?: number | string
}

interface PieLegendOptionLike {
  readonly legend?: LegendOptionLike | readonly LegendOptionLike[]
}

interface LegendAction {
  readonly type: 'legendSelect' | 'legendUnSelect'
  readonly name: string
}

const VIEW = {
  path: 'gallery/collection-by-genre/collection-by-genre.base',
  viewName: 'Collection by genre',
}
const GENRE_COUNT = 26

/** Runs an optional legend action, then reads the first slice and the page text. */
async function readLegend(
  page: Parameters<typeof getChartOption>[0],
  action: LegendAction | null = null,
): Promise<{ readonly firstSlice: string; readonly pageText: string }> {
  return evaluateObsidian(
    page,
    (app, args: { readonly action: LegendAction | null }) => {
      interface ElementLike {
        readonly invisible?: boolean
        readonly style?: { readonly text?: unknown }
      }
      interface ChartLike {
        readonly chart: {
          readonly dispatchAction: (payload: LegendAction) => void
          readonly getModel: () => {
            readonly getSeriesByIndex: (
              index: number,
            ) =>
              | { readonly getData: () => { readonly getName: (index: number) => string } }
              | undefined
          }
          readonly getZr: () => {
            readonly storage: { readonly getDisplayList: () => readonly ElementLike[] }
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
        const children: readonly unknown[] = Object.values(value)
        return children.reduce<ChartLike | undefined>(
          (found, child) => found ?? findChartView(child, depth + 1, nextVisited),
          undefined,
        )
      }

      const chart = findChartView(app.workspace.getLeaf(false).view, 0, [])?.chart
      if (!chart) {
        return { firstSlice: '', pageText: '' }
      }
      if (args.action) {
        chart.dispatchAction(args.action)
      }
      const pageText = chart
        .getZr()
        .storage.getDisplayList()
        .map(element => (element.invisible ? undefined : element.style?.text))
        .find((text): text is string => typeof text === 'string' && /^\d+\/\d+$/.test(text))
      return {
        firstSlice: chart.getModel().getSeriesByIndex(0)?.getData().getName(0) ?? '',
        pageText: pageText ?? '',
      }
    },
    { action },
  )
}

test.describe('gallery recipe: collection by genre', () => {
  test('pages a long vertical legend and removes a slice when its entry is hidden', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<PieLegendOptionLike>(await getChartOption(page))
    const legend = Array.isArray(option?.legend) ? option.legend[0] : option?.legend
    expect(legend).toMatchObject({ type: 'scroll', orient: 'vertical', right: 0 })

    const sliceCount = (): Promise<number> => getSeriesDataCount(page, { seriesIndex: 0 })
    await expect.poll(sliceCount, { timeout: 15_000 }).toBe(GENRE_COUNT)

    await expect
      .poll(async () => (await readLegend(page)).pageText, { timeout: 5_000 })
      .toMatch(/^1\/[2-9]$/)

    const { firstSlice } = await readLegend(page)
    expect(firstSlice).not.toBe('')
    await readLegend(page, { type: 'legendUnSelect', name: firstSlice })
    try {
      await expect.poll(sliceCount, { timeout: 5_000 }).toBe(GENRE_COUNT - 1)
    } finally {
      await readLegend(page, { type: 'legendSelect', name: firstSlice })
    }
  })
})
