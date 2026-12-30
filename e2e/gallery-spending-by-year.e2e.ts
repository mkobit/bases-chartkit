import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'

const VIEW = {
  path: 'gallery/spending-by-year/spending-by-year.base',
  viewName: 'Spending by year',
}

test.describe('gallery recipe: spending by year', () => {
  test('moving a note outside the displayed years changes only its original pie', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<{
      readonly series: readonly { readonly name?: string }[]
    }>(await getChartOption(page))
    expect(option?.series.map(series => series.name)).toEqual(['2022', '2023', '2024', '2025'])

    const counts = async (): Promise<string> =>
      (
        await Promise.all(
          [0, 1, 2, 3].map(seriesIndex => getSeriesDataCount(page, { seriesIndex })),
        )
      ).join(' / ')
    await expect.poll(counts, { timeout: 15_000 }).toBe('5 / 5 / 5 / 5')

    await evaluateObsidian(page, async app => {
      const file = app.vault.getFileByPath('gallery/spending-by-year/notes/Spend-00.md')
      if (!file) {
        throw new Error('expected the first Spending by year note')
      }
      await app.vault.process(file, text => text.replace('Year: 2022', 'Year: 2026'))
    })
    try {
      await expect.poll(counts, { timeout: 15_000 }).toBe('4 / 5 / 5 / 5')
    } finally {
      await evaluateObsidian(page, async app => {
        const file = app.vault.getFileByPath('gallery/spending-by-year/notes/Spend-00.md')
        if (file) {
          await app.vault.process(file, text => text.replace('Year: 2026', 'Year: 2022'))
        }
      })
    }
  })
})
