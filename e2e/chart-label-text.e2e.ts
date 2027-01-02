import { test, expect } from './fixtures/obsidian'
import { evaluateObsidian, hoverChartDataPointAndGetTooltip } from './helpers/evaluate'

test('the tooltip preserves punctuation in a note label', async ({ obsidianPage: { page } }) => {
  const path = 'bar/notes/Dept-Spend-0.md'
  const label = `<draft> & 'review' "today"`
  const original = await evaluateObsidian(
    page,
    async (app, args: { path: string; label: string }) => {
      const file = app.vault.getFileByPath(args.path)
      if (!file) {
        throw new Error('Expected the first department note')
      }
      const contents = await app.vault.read(file)
      await app.vault.process(file, text =>
        text.replace('Department: "Engineering"', `Department: ${JSON.stringify(args.label)}`),
      )
      return contents
    },
    { path, label },
  )

  try {
    await evaluateObsidian(page, async app => {
      await new Promise<void>(resolve => {
        app.workspace.onLayoutReady(() => resolve())
      })
      await app.workspace.getLeaf('tab').setViewState({
        type: 'bases',
        state: { file: 'bar/Basic.base', viewName: 'Department spend' },
        active: true,
      })
    })
    const text = await hoverChartDataPointAndGetTooltip(page, { seriesIndex: 0, dataIndex: 0 })
    expect(text).toContain(`Department: ${label}`)
    await expect(page.locator('.bases-echarts b')).toHaveCount(1)
    await expect(page.locator('.bases-echarts span[style*="background-color"]')).toHaveCount(1)
  } finally {
    await evaluateObsidian(
      page,
      async (app, args: { path: string; original: string }) => {
        const file = app.vault.getFileByPath(args.path)
        if (file) {
          await app.vault.modify(file, args.original)
        }
      },
      { path, original },
    )
  }
})
