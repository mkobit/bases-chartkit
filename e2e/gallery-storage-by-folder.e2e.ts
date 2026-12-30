import { test, expect } from './fixtures/obsidian'
import { asOptionLike, evaluateObsidian, getChartOption, openBasesView } from './helpers/evaluate'

interface TreemapOptionLike {
  readonly series?: readonly {
    readonly type?: string
    readonly upperLabel?: { readonly show?: boolean; readonly height?: number }
    readonly label?: { readonly show?: boolean; readonly formatter?: string }
  }[]
}

interface ParentHeaderLayout {
  readonly headerHeight: number
  readonly firstChildTop: number
}

async function readParentHeaderLayouts(
  page: Parameters<typeof evaluateObsidian>[0],
): Promise<readonly ParentHeaderLayout[]> {
  return evaluateObsidian(page, app => {
    interface TreemapLayoutLike {
      readonly y?: number
      readonly upperLabelHeight?: number
    }
    interface TreeNodeLike {
      readonly children: readonly TreeNodeLike[]
      readonly getLayout: () => TreemapLayoutLike | undefined
    }
    interface SeriesDataLike {
      readonly tree?: { readonly root: TreeNodeLike }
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
    const root = chartView?.chart?.getModel().getSeriesByIndex(0)?.getData().tree?.root
    if (!root) {
      return []
    }

    const visit = (node: TreeNodeLike): readonly ParentHeaderLayout[] => {
      const layout = node.getLayout()
      const childTops = node.children
        .map(child => child.getLayout()?.y)
        .filter((y): y is number => typeof y === 'number')
      const ownLayout =
        node.children.length > 0 && layout?.upperLabelHeight && layout.upperLabelHeight > 0
          ? (() => {
              const firstChildTop = childTops.length > 0 ? Math.min(...childTops) : undefined
              return firstChildTop === undefined
                ? []
                : [{ headerHeight: layout.upperLabelHeight, firstChildTop }]
            })()
          : []
      return [...ownLayout, ...node.children.flatMap(visit)]
    }
    return visit(root)
  })
}

test.describe('gallery recipe: storage by folder', () => {
  test('shows parent headers above child labels without overlap', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, {
      path: 'gallery/storage-by-folder/storage-by-folder.base',
      viewName: 'Storage by folder',
    })

    const option = asOptionLike<TreemapOptionLike>(await getChartOption(page))
    const series = option?.series?.find(item => item.type === 'treemap')
    expect(series?.upperLabel).toEqual(expect.objectContaining({ show: true, height: 32 }))
    expect(series?.label).toEqual(expect.objectContaining({ show: true, formatter: '{b}\n{c} GB' }))

    await expect.poll(() => readParentHeaderLayouts(page), { timeout: 15_000 }).not.toEqual([])
    const layouts = await readParentHeaderLayouts(page)
    expect(layouts.length).toBeGreaterThan(0)
    expect(layouts.every(({ headerHeight, firstChildTop }) => firstChildTop >= headerHeight)).toBe(
      true,
    )
  })
})
