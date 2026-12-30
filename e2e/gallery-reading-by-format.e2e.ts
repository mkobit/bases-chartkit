import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getSeriesDataCount,
  openBasesView,
} from './helpers/evaluate'

test.describe('gallery recipe: reading by format', () => {
  test('both filtered series use the current query rows after a note edit', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, {
      path: 'gallery/reading-by-format/reading-by-format.base',
      viewName: 'Reading by format',
    })

    const option = asOptionLike<{ readonly series: readonly { readonly name?: string }[] }>(
      await getChartOption(page),
    )
    expect(option?.series.map(series => series.name)).toEqual(['Print', 'Audiobook'])

    const counts = async (): Promise<string> =>
      [
        await getSeriesDataCount(page, { seriesIndex: 0 }),
        await getSeriesDataCount(page, { seriesIndex: 1 }),
      ].join(' / ')
    await expect.poll(counts, { timeout: 15_000 }).toBe('12 / 12')

    // Move one note from the Print filter to the Audiobook filter.
    await evaluateObsidian(page, async app => {
      const file = app.vault.getFileByPath('gallery/reading-by-format/notes/Format-00.md')
      if (!file) {
        throw new Error('expected the first Reading by format note')
      }
      await app.vault.process(file, text => text.replace('Format: "Print"', 'Format: "Audiobook"'))
    })
    try {
      await expect.poll(counts, { timeout: 15_000 }).toBe('11 / 13')
    } finally {
      // Suites share one vault, so restore the note.
      await evaluateObsidian(page, async app => {
        const file = app.vault.getFileByPath('gallery/reading-by-format/notes/Format-00.md')
        if (file) {
          await app.vault.process(file, text =>
            text.replace('Format: "Audiobook"', 'Format: "Print"'),
          )
        }
      })
    }
  })
})
