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

const VIEW = {
  path: 'gallery/collection-by-genre/collection-by-genre.base',
  viewName: 'Collection by genre',
}

async function readFirstSliceName(page: Parameters<typeof getChartOption>[0]): Promise<string> {
  const name = await evaluateObsidian(page, app => {
    interface SeriesDataLike {
      readonly getName: (idx: number) => string
    }
    interface SeriesModelLike {
      readonly getData: () => SeriesDataLike
    }
    interface EChartsModelLike {
      readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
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

    return chartView?.chart?.getModel().getSeriesByIndex(0)?.getData().getName(0) ?? ''
  })
  return name
}

async function setLegendEntrySelected(
  page: Parameters<typeof getChartOption>[0],
  args: { readonly name: string; readonly selected: boolean },
): Promise<void> {
  await evaluateObsidian(
    page,
    (app, a) => {
      interface ChartLike {
        readonly chart: {
          readonly dispatchAction: (payload: {
            readonly type: string
            readonly name: string
          }) => void
        } | null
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

      chartView?.chart?.dispatchAction({
        type: a.selected ? 'legendSelect' : 'legendUnSelect',
        name: a.name,
      })
    },
    args,
  )
}

test.describe('gallery recipe: collection by genre', () => {
  test('uses a scrollable vertical legend and removes a slice when its entry is hidden', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<PieLegendOptionLike>(await getChartOption(page))
    const legend = Array.isArray(option?.legend) ? option.legend[0] : option?.legend
    expect(legend?.type).toBe('scroll')
    expect(legend?.orient).toBe('vertical')
    expect(legend?.right).toBe(0)

    await expect
      .poll(() => getSeriesDataCount(page, { seriesIndex: 0 }), { timeout: 15_000 })
      .toBe(16)

    const targetName = await readFirstSliceName(page)
    expect(targetName.length).toBeGreaterThan(0)

    await setLegendEntrySelected(page, { name: targetName, selected: false })
    try {
      await expect
        .poll(() => getSeriesDataCount(page, { seriesIndex: 0 }), { timeout: 5_000 })
        .toBe(15)
    } finally {
      await setLegendEntrySelected(page, { name: targetName, selected: true })
    }
  })
})
