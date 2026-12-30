import type { ChordSeriesOption } from 'echarts'
import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  hoverChartDataPointAndGetTooltip,
  openBasesView,
} from './helpers/evaluate'

interface ChordOptionLike {
  readonly series?: readonly ChordSeriesOption[]
}

const VIEW = { path: 'chord/Basic.base', viewName: 'Support ticket handoffs (chord)' }

test.describe('chord chart rendering', () => {
  test('draws flows in both directions and follows a note edit', async ({
    obsidianPage: { page },
  }) => {
    const flowBetween = async (source: string, target: string) => {
      const option = asOptionLike<ChordOptionLike>(await getChartOption(page))
      return option?.series?.[0]?.links?.find(
        link => link.source === source && link.target === target,
      )?.value
    }

    await openBasesView(page, VIEW)
    expect(await flowBetween('Billing', 'Accounts')).toBe(42)
    expect(await flowBetween('Accounts', 'Billing')).toBe(31)

    await evaluateObsidian(page, async app => {
      const file = app.vault
        .getMarkdownFiles()
        .find(
          note =>
            note.path.startsWith('chord/notes/') &&
            app.metadataCache.getFileCache(note)?.frontmatter?.['Tickets'] === 31,
        )
      if (!file) {
        throw new Error('expected the Accounts to Billing note')
      }
      await app.vault.process(file, text => text.replace('Tickets: 31', 'Tickets: 55'))
    })
    await expect.poll(() => flowBetween('Accounts', 'Billing'), { timeout: 15_000 }).toBe(55)
    expect(await flowBetween('Billing', 'Accounts')).toBe(42)
  })

  test('shows the name and total of a team in the tooltip', async ({ obsidianPage: { page } }) => {
    await openBasesView(page, VIEW)
    const option = asOptionLike<ChordOptionLike>(await getChartOption(page))
    const names = option?.series?.[0]?.data?.map(node =>
      typeof node === 'object' && node !== null && 'name' in node ? node.name : undefined,
    )
    const dataIndex = names?.indexOf('Returns') ?? -1
    expect(dataIndex).toBeGreaterThanOrEqual(0)

    const tooltip = await hoverChartDataPointAndGetTooltip(page, { seriesIndex: 0, dataIndex })
    expect(tooltip).toContain('Returns')
    // 38 to Billing, 16 from Billing, and 11 to Accounts.
    expect(tooltip).toContain('65')
  })
})
