import { expect, test } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesVisualValues,
  openBasesView,
} from './helpers/evaluate'

interface DatasetRowLike {
  readonly '_file'?: string
  readonly 'note.Effort'?: unknown
  readonly 'note.Score'?: unknown
}

interface TasksOptionLike {
  readonly dataset?: readonly { readonly source?: readonly DatasetRowLike[] }[]
  readonly series?: readonly {
    readonly type?: string
    readonly encode?: { readonly x?: unknown; readonly y?: unknown }
  }[]
}

interface TaskSnapshot {
  readonly effort: number
  readonly score: number
  readonly width: number
  readonly color: unknown
}

const VIEW = {
  path: 'gallery/tasks-by-effort-and-score/tasks-by-effort-and-score.base',
  viewName: 'Tasks by effort and score',
}
const TASK_PATH = 'gallery/tasks-by-effort-and-score/notes/Task-00.md'

async function getTaskSnapshot(
  page: Parameters<typeof getChartOption>[0],
): Promise<TaskSnapshot | null> {
  const option = asOptionLike<TasksOptionLike>(await getChartOption(page))
  const series = option?.series?.[0]
  const source = option?.dataset?.[0]?.source ?? []
  const rowIndex = source.findIndex(row => row._file === TASK_PATH)
  const row = source[rowIndex]
  if (
    series?.type !== 'bar' ||
    series.encode?.x !== 'note.Effort' ||
    series.encode?.y !== 'note.Task' ||
    rowIndex < 0 ||
    typeof row?.['note.Effort'] !== 'number' ||
    typeof row['note.Score'] !== 'number'
  ) {
    return null
  }

  const width = await evaluateObsidian(
    page,
    (app, args: { readonly rowIndex: number }) => {
      interface SeriesDataLike {
        readonly getItemLayout: (index: number) => unknown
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
      const layout = chartView?.chart
        ?.getModel()
        .getSeriesByIndex(0)
        ?.getData()
        .getItemLayout(args.rowIndex)
      return layout !== null && typeof layout === 'object' && 'width' in layout
        ? layout.width
        : null
    },
    { rowIndex },
  )
  const styles = await getSeriesVisualValues(page, { seriesIndex: 0, visualKey: 'style' })
  const style = styles[rowIndex]
  const color = style && typeof style === 'object' && 'fill' in style ? style.fill : null
  return typeof width === 'number' && typeof color === 'string'
    ? {
        effort: row['note.Effort'],
        score: row['note.Score'],
        width,
        color,
      }
    : null
}

test.describe('gallery recipe: tasks by effort and score', () => {
  test('note edits change the bar length and continuous color value', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const originalNote = await evaluateObsidian(
      page,
      async (app, path: string) => {
        const file = app.vault.getFileByPath(path)
        if (!file) {
          throw new Error('expected the first task note')
        }
        return app.vault.read(file)
      },
      TASK_PATH,
    )

    const editTask = async (effort: number, score: number): Promise<void> =>
      evaluateObsidian(
        page,
        async (app, args: { path: string; effort: number; score: number }) => {
          const file = app.vault.getFileByPath(args.path)
          if (!file) {
            throw new Error('expected the first task note')
          }
          await app.vault.process(file, text =>
            text
              .replace(/^Effort:.*$/m, `Effort: ${args.effort}`)
              .replace(/^Score:.*$/m, `Score: ${args.score}`),
          )
        },
        { path: TASK_PATH, effort, score },
      )

    try {
      await editTask(3, 20)
      await expect
        .poll(async () => {
          const snapshot = await getTaskSnapshot(page)
          return [snapshot?.effort, snapshot?.score]
        })
        .toEqual([3, 20])
      const low = await getTaskSnapshot(page)
      if (!low) {
        throw new Error('expected the low effort and score to reach the chart')
      }

      await editTask(17, 95)
      await expect
        .poll(async () => {
          const snapshot = await getTaskSnapshot(page)
          return [snapshot?.effort, snapshot?.score]
        })
        .toEqual([17, 95])
      const high = await getTaskSnapshot(page)
      if (!high) {
        throw new Error('expected the high effort and score to reach the chart')
      }

      expect(high.width).toBeGreaterThan(low.width)
      expect(high.color).not.toBe(low.color)
    } finally {
      await evaluateObsidian(
        page,
        async (app, args: { path: string; content: string }) => {
          const file = app.vault.getFileByPath(args.path)
          if (file) {
            await app.vault.modify(file, args.content)
          }
        },
        { path: TASK_PATH, content: originalNote },
      )
    }
  })
})
