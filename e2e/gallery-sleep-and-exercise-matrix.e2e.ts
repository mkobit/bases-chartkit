import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'
import type { Page } from './fixtures/obsidian'

const VIEW = {
  path: 'gallery/sleep-and-exercise-matrix/sleep-and-exercise-matrix.base',
  viewName: 'Sleep and exercise matrix',
}

const PANEL_DIMENSIONS = [
  ['note.SleepHours', 'note.ExerciseMinutes'],
  ['note.SleepHours', 'note.MoodScore'],
  ['note.ExerciseMinutes', 'note.MoodScore'],
  ['note.RestingPulse', 'note.SleepHours'],
] as const

async function readFirstPanelPoints(page: Page): Promise<readonly (readonly unknown[])[]> {
  return evaluateObsidian(page, app => {
    interface ChartLike {
      readonly chart: {
        readonly getModel: () => {
          readonly getSeriesByIndex: (index: number) =>
            | {
                readonly getData: () => {
                  readonly get: (dimension: string, index: number) => unknown
                }
              }
            | undefined
        }
      } | null
    }
    const isChartLike = (value: unknown): value is ChartLike =>
      value !== null &&
      typeof value === 'object' &&
      'getChartOption' in value &&
      typeof value.getChartOption === 'function' &&
      'chart' in value &&
      value.chart !== null &&
      typeof value.chart === 'object' &&
      'getModel' in value.chart &&
      typeof value.chart.getModel === 'function'
    const findChart = (
      value: unknown,
      depth: number,
      seen: readonly unknown[],
    ): ChartLike | undefined => {
      if (value === null || typeof value !== 'object' || depth > 8 || seen.includes(value)) {
        return undefined
      }
      if (isChartLike(value)) {
        return value
      }
      const nextSeen = [...seen, value]
      return Object.values(value).reduce<ChartLike | undefined>(
        (found, child) => found ?? findChart(child, depth + 1, nextSeen),
        undefined,
      )
    }
    const chart = findChart(app.workspace.getLeaf(false).view, 0, [])?.chart
    if (!chart) {
      return []
    }
    const dimensions = [
      ['note.SleepHours', 'note.ExerciseMinutes'],
      ['note.SleepHours', 'note.MoodScore'],
      ['note.ExerciseMinutes', 'note.MoodScore'],
      ['note.RestingPulse', 'note.SleepHours'],
    ] as const
    return dimensions.map((pair, seriesIndex) => {
      const data = chart.getModel().getSeriesByIndex(seriesIndex)?.getData()
      return data ? pair.map(dimension => data.get(dimension, 0)) : []
    })
  })
}

test.describe('gallery recipe: sleep and exercise matrix', () => {
  test('one note edit updates all four scatter panels', async ({ obsidianPage: { page } }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<{
      readonly series: readonly {
        readonly name?: string
        readonly encode?: { readonly x?: string; readonly y?: string }
      }[]
    }>(await getChartOption(page))
    expect(option?.series.map(series => series.name)).toEqual([
      'Sleep and exercise',
      'Sleep and mood',
      'Exercise and mood',
      'Pulse and sleep',
    ])
    expect(option?.series.map(series => [series.encode?.x, series.encode?.y])).toEqual(
      PANEL_DIMENSIONS.map(pair => [...pair]),
    )

    await expect
      .poll(
        async () =>
          Promise.all([0, 1, 2, 3].map(seriesIndex => getSeriesDataCount(page, { seriesIndex }))),
        { timeout: 15_000 },
      )
      .toEqual([24, 24, 24, 24])
    const before = await readFirstPanelPoints(page)
    const originalNote = await evaluateObsidian(page, async app => {
      const file = app.vault.getFileByPath('gallery/sleep-and-exercise-matrix/notes/Session-00.md')
      if (!file) {
        throw new Error('expected the first Sleep and exercise matrix note')
      }
      return app.vault.read(file)
    })

    await evaluateObsidian(page, async app => {
      const file = app.vault.getFileByPath('gallery/sleep-and-exercise-matrix/notes/Session-00.md')
      if (!file) {
        throw new Error('expected the first Sleep and exercise matrix note')
      }
      await app.vault.process(file, text =>
        text
          .replace(/SleepHours: \d+/, 'SleepHours: 10')
          .replace(/ExerciseMinutes: \d+/, 'ExerciseMinutes: 120')
          .replace(/MoodScore: \d+/, 'MoodScore: 10')
          .replace(/RestingPulse: \d+/, 'RestingPulse: 90'),
      )
    })
    try {
      const after = [
        [10, 120],
        [10, 10],
        [120, 10],
        [90, 10],
      ]
      await expect.poll(readFirstPanelPoints.bind(null, page), { timeout: 15_000 }).toEqual(after)
      const changedPanels = before.map((pair, index) =>
        pair.some((value, dimensionIndex) => value !== after[index]?.[dimensionIndex]),
      )
      expect(changedPanels).toEqual([true, true, true, true])
    } finally {
      await evaluateObsidian(
        page,
        async (app, args: { readonly originalNote: string }) => {
          const file = app.vault.getFileByPath(
            'gallery/sleep-and-exercise-matrix/notes/Session-00.md',
          )
          if (file) {
            await app.vault.modify(file, args.originalNote)
          }
        },
        { originalNote },
      )
    }
  })
})
