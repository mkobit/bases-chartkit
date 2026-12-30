import { test, expect } from './fixtures/obsidian'
import type { Page } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  VAULT_INDEXED_POLL_TIMEOUT_MS,
} from './helpers/evaluate'

interface AxisLike {
  readonly type?: string
}

interface LayoutOptionLike {
  readonly yAxis?: AxisLike | readonly AxisLike[]
  readonly series?: ReadonlyArray<{
    readonly orient?: string
    readonly layout?: string
    readonly lineStyle?: { readonly curveness?: number }
  }>
}

async function openExample(page: Page, chartType: string, viewName: string): Promise<void> {
  await evaluateObsidian(
    page,
    async (app, args: { path: string; viewName: string }) => {
      await new Promise<void>(resolve => {
        app.workspace.onLayoutReady(() => resolve())
      })
      await app.workspace.getLeaf('tab').setViewState({
        type: 'bases',
        state: { file: args.path, viewName: args.viewName },
        active: true,
      })
    },
    { path: `${chartType}/Basic.base`, viewName },
  )
}

// These layouts come only from the options in the example .base files, so the
// tests also find a flip option or an ECharts option that the view ignores.
test.describe('example layout variants', () => {
  const variants = [
    {
      chartType: 'histogram',
      viewName: 'Request latency (flipped axis)',
      layout: { yAxisType: 'category' },
    },
    {
      chartType: 'waterfall',
      viewName: 'Budget waterfall (flipped axis)',
      layout: { yAxisType: 'category' },
    },
    {
      chartType: 'bullet',
      viewName: 'KPI bullet chart (flipped axis)',
      layout: { yAxisType: 'category' },
    },
    {
      chartType: 'sankey',
      viewName: 'User funnel flow (vertical)',
      layout: { orient: 'vertical' },
    },
    {
      chartType: 'tree',
      viewName: 'Project tasks tree (radial)',
      layout: { layout: 'radial' },
    },
    {
      chartType: 'lines',
      viewName: 'Route lines (curved)',
      layout: { curveness: 0.25 },
    },
  ] as const

  for (const { chartType, viewName, layout } of variants) {
    test(`${chartType} example applies the layout of "${viewName}"`, async ({
      obsidianPage: { page },
    }) => {
      await openExample(page, chartType, viewName)

      await expect
        .poll(
          async () => {
            const option = asOptionLike<LayoutOptionLike>(await getChartOption(page))
            const yAxis = [option?.yAxis ?? []].flat()[0]
            const series = option?.series?.[0]
            return {
              yAxisType: yAxis?.type,
              orient: series?.orient,
              layout: series?.layout,
              curveness: series?.lineStyle?.curveness,
            }
          },
          { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS },
        )
        .toMatchObject(layout)
      expect(await page.locator('.bases-echarts-error').count()).toBe(0)
    })
  }
})
