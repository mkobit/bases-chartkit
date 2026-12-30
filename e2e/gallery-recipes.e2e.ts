import { collectChartViews } from '../scripts/survey-chart-types'
import { test, expect } from './fixtures/obsidian'
import { asOptionLike, getChartOption, getSeriesDataCount, openBasesView } from './helpers/evaluate'

const RECIPE_VIEWS = collectChartViews().filter(view => view.baseFile.startsWith('gallery/'))

test.describe('gallery recipes', () => {
  for (const { baseFile, viewName } of RECIPE_VIEWS) {
    test(`${viewName} gives note data to every series`, async ({ obsidianPage: { page } }) => {
      await openBasesView(page, { path: baseFile, viewName })

      const option = asOptionLike<{ readonly series?: readonly unknown[] }>(
        await getChartOption(page),
      )
      const seriesCount = option?.series?.length ?? 0
      expect(seriesCount).toBeGreaterThan(0)
      for (let seriesIndex = 0; seriesIndex < seriesCount; seriesIndex++) {
        await expect
          .poll(() => getSeriesDataCount(page, { seriesIndex }), { timeout: 15_000 })
          .toBeGreaterThan(0)
      }
    })
  }
})
