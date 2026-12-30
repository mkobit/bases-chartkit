import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  openBasesView,
  waitForVaultIndexed,
} from './helpers/evaluate'

const VINTAGE_FIRST_COLOR = '#d87c7c'

test.describe('chart theme option', () => {
  // Bases keeps the chart view when only the options or the selected view of a
  // base file change, so the chart must not keep the theme that it started with.
  test('changes the colors when the user opens a view with a different theme', async ({
    obsidianPage: { page },
  }) => {
    const readColors = async () =>
      asOptionLike<{ readonly color?: readonly string[] }>(await getChartOption(page))?.color ?? []

    await openBasesView(page, {
      path: 'line/Basic.base',
      viewName: 'Revenue trend',
    })
    await waitForVaultIndexed(page)
    await expect.poll(async () => (await readColors()).length).toBeGreaterThan(0)
    const obsidianColors = await readColors()
    expect(obsidianColors).not.toContain(VINTAGE_FIRST_COLOR)

    const openInSameTab = (viewName: string) =>
      evaluateObsidian(
        page,
        async (app, name) => {
          await app.workspace.getLeaf(false).setViewState({
            type: 'bases',
            state: { file: 'line/Basic.base', viewName: name },
            active: true,
          })
        },
        viewName,
      )

    await openInSameTab('Revenue trend (vintage theme)')
    await expect.poll(async () => (await readColors())[0]).toBe(VINTAGE_FIRST_COLOR)

    await openInSameTab('Revenue trend')
    await expect.poll(readColors).toEqual(obsidianColors)
  })
})
