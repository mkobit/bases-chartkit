import { test, expect } from './fixtures/obsidian'
import {
  evaluateObsidian,
  hoverChartDataPointAndGetTooltip,
  VAULT_INDEXED_POLL_TIMEOUT_MS,
} from './helpers/evaluate'

test.describe('bubble chart rendering', () => {
  // Regression coverage for bck-44j: bubble reuses scatter.ts's transformer
  // with no seriesProp bound, so every row lands in a single, unfiltered
  // series -- a direct 1:1 row-to-dataIndex mapping like bar's, unlike
  // scatter/effect-scatter/polar-scatter's seriesProp-grouped siblings.
  test('hovering the first point shows its series name and coordinates in the tooltip', async ({
    obsidianPage: { page },
  }) => {
    await evaluateObsidian(
      page,
      async (app, args: { path: string; viewName: string }) => {
        await new Promise<void>(resolve => {
          app.workspace.onLayoutReady(() => resolve())
        })
        const leaf = app.workspace.getLeaf('tab')
        await leaf.setViewState({
          type: 'bases',
          state: { file: args.path, viewName: args.viewName },
          active: true,
        })
      },
      { path: 'bubble/Basic.base', viewName: 'Project effort and value (bubble)' },
    )

    await expect
      .poll(async () => page.locator('.bases-echarts canvas').count(), {
        timeout: VAULT_INDEXED_POLL_TIMEOUT_MS,
      })
      .toBeGreaterThan(0)

    // Project-00.md is the first note: { EffortWeeks: 37, ValueScore: 88,
    // Budget: 210 }. The view has no seriesProp, so scatter.ts gives the one
    // series the name of the y axis.
    const tooltipText = await hoverChartDataPointAndGetTooltip(page, {
      seriesIndex: 0,
      dataIndex: 0,
    })

    // Regression coverage for bck-i9b.8: see scatter-chart-rendering.e2e.ts's
    // identical comment -- scatter.ts's custom formatter (shared by bubble)
    // labels each value with its axis/size name instead of ECharts' default
    // bare, unlabeled comma-joined list.
    expect(tooltipText).toContain('Value score')
    expect(tooltipText).toContain('Effort (weeks): 37')
    expect(tooltipText).toContain('Value score: 88')
    expect(tooltipText).toContain('Budget: 210')
  })
})
