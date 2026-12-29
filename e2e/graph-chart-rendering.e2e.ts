import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  showDataItemTooltip,
  waitForVaultIndexed,
  VAULT_INDEXED_POLL_TIMEOUT_MS,
} from './helpers/evaluate'

interface GraphOptionLike {
  readonly series?: ReadonlyArray<{ readonly data?: ReadonlyArray<{ readonly name?: string }> }>
}

test.describe('graph chart rendering', () => {
  // The force layout gives each node a random start position, so the final
  // positions are different in each run. In some runs the label of a different
  // node covers the target node, and a pointer then hits that label and shows
  // the tooltip of the wrong node. Address each node by its data index instead
  // of by its position.
  test('the tooltip of a graph node shows the name of that node', async ({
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
      { path: 'graph/Basic.base', viewName: 'Network topology (graph)' },
    )

    await expect
      .poll(
        async () => {
          const opt = asOptionLike<GraphOptionLike>(await getChartOption(page))
          return opt?.series?.[0]?.data?.length ?? 0
        },
        { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS },
      )
      .toBeGreaterThan(0)

    // Bases can re-render while indexing catches up, which can change the order
    // of the nodes between the option read and the tooltip read.
    await waitForVaultIndexed(page)
    const option = asOptionLike<GraphOptionLike>(await getChartOption(page))
    const nodeNames = (option?.series?.[0]?.data ?? []).map(node => node.name)

    for (const nodeName of ['Edge Router', 'API Gateway', 'Primary Postgres']) {
      const dataIndex = nodeNames.indexOf(nodeName)
      expect(dataIndex).toBeGreaterThanOrEqual(0)
      const tooltipText = await showDataItemTooltip(page, { seriesIndex: 0, dataIndex })
      expect(tooltipText ?? '').toContain(nodeName)
    }
  })
})
