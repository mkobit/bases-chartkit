import { test, expect } from './fixtures/obsidian'
import type { ObsidianPageObject } from './fixtures/obsidian'
import { evaluateObsidian, VAULT_INDEXED_POLL_TIMEOUT_MS } from './helpers/evaluate'

const VIEW = '![[bar/Basic.base#Department spend]]'
const OTHER_VIEW = '![[pie/Basic.base#Sales by region (pie)]]'

const baseBlock = (...options: readonly string[]) =>
  [
    '```base',
    'views:',
    '  - type: bar-chart',
    '    name: Department spend',
    '    xAxisProp: note.Department',
    '    yAxisProp: note.Spend',
    ...options,
    '    filters:',
    '      and:',
    '        - file.folder == "bar/notes"',
    '```',
  ].join('\n')

interface PanelSize {
  readonly panel: number
  readonly content: number
  readonly charts: readonly number[]
  readonly canvas: number
}

// A dashboard plugin puts an embed in a box with a fixed height. This gives the
// block around the embed the same style, so the test needs no dashboard plugin.
async function setPanelHeight(page: ObsidianPageObject, height: number): Promise<void> {
  await page.evaluate((panelHeight: number) => {
    document.getElementById('test-panel-style')?.remove()
    document.head.createEl('style', {
      attr: { id: 'test-panel-style' },
      text: `.markdown-preview-section > div:has(.bases-embed) { height: ${panelHeight}px; overflow: auto; }`,
    })
  }, height)
}

const readPanel = (page: ObsidianPageObject): Promise<PanelSize | null> =>
  page.evaluate(() => {
    const panel = document.querySelector('.markdown-preview-section > div:has(.bases-embed)')
    return panel === null
      ? null
      : {
          panel: panel.clientHeight,
          content: panel.scrollHeight,
          // The plugin draws a chart when it becomes visible, so a chart below the fold has no canvas.
          charts: Array.from(panel.querySelectorAll('.bases-echarts'), chart =>
            Math.round(chart.getBoundingClientRect().height),
          ),
          canvas: Math.round(
            panel.querySelector('.bases-echarts canvas')?.getBoundingClientRect().height ?? 0,
          ),
        }
  })

async function withFile(
  page: ObsidianPageObject,
  path: string,
  content: string,
  run: () => Promise<void>,
): Promise<void> {
  try {
    await evaluateObsidian(
      page,
      async (app, args: { path: string; content: string }) => {
        await new Promise<void>(resolve => {
          app.workspace.onLayoutReady(() => resolve())
        })
        const file = await app.vault.create(args.path, args.content)
        await app.workspace.getLeaf('tab').openFile(file, { state: { mode: 'preview' } })
      },
      { path, content },
    )
    await run()
  } finally {
    await page.evaluate(() => {
      document.getElementById('test-panel-style')?.remove()
    })
    await evaluateObsidian(
      page,
      async (app, filePath: string) => {
        // A Canvas saves its file when it closes, so wait for that before the file is deleted.
        const leaves = ['markdown', 'canvas'].flatMap(type => app.workspace.getLeavesOfType(type))
        await Promise.all(leaves.map(leaf => leaf.setViewState({ type: 'empty' })))
        leaves.forEach(leaf => leaf.detach())
        const file = app.vault.getFileByPath(filePath)
        if (file) {
          await app.fileManager.trashFile(file)
        }
      },
      path,
    )
  }
}

const POLL = { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS }
const NOTE = 'charts-in-panels-test.md'

/** The chart uses the space below the Bases toolbar, and the panel does not scroll. */
async function expectChartFillsPanel(page: ObsidianPageObject, height: number): Promise<void> {
  await expect
    .poll(async () => {
      const size = await readPanel(page)
      const [chart = 0, ...others] = size?.charts ?? []
      return {
        fits: size !== null && size.content <= size.panel && size.panel === height,
        fills: chart > height - 80 && chart < height,
        drawn: size?.canvas === chart,
        others: others.length,
      }
    }, POLL)
    .toEqual({ fits: true, fills: true, drawn: true, others: 0 })
}

test.describe('charts in panels with a fixed height', () => {
  for (const { name, content } of [
    { name: 'an embedded view', content: VIEW },
    { name: 'a base code block', content: baseBlock() },
  ]) {
    test(`${name} fills the panel and follows its height`, async ({ obsidianPage: { page } }) => {
      await setPanelHeight(page, 300)
      await withFile(page, NOTE, content, async () => {
        await expectChartFillsPanel(page, 300)
        await setPanelHeight(page, 500)
        await expectChartFillsPanel(page, 500)
        await setPanelHeight(page, 250)
        await expectChartFillsPanel(page, 250)
      })
    })
  }

  for (const { name, height, content, charts } of [
    {
      name: 'the height option of the view',
      height: 300,
      content: baseBlock('    height: 320px'),
      charts: [320],
    },
    {
      name: 'the default height in a panel that is too low',
      height: 100,
      content: VIEW,
      charts: [400],
    },
    {
      name: 'the default height for two charts in one panel',
      height: 300,
      content: `${VIEW}\n${OTHER_VIEW}`,
      charts: [400, 400],
    },
  ]) {
    test(`uses ${name}`, async ({ obsidianPage: { page } }) => {
      await setPanelHeight(page, height)
      await withFile(page, NOTE, content, async () => {
        await expect
          .poll(async () => {
            // A chart gets its height when it becomes visible, so show the last one.
            await page.evaluate(() => {
              const charts = Array.from(document.querySelectorAll('.bases-embed'))
              charts.at(-1)?.scrollIntoView({ block: 'end' })
            })
            return (await readPanel(page))?.charts
          }, POLL)
          .toEqual(charts)
      })
    })
  }

  test('fills a file card on a Canvas', async ({ obsidianPage: { page } }) => {
    const card = {
      id: 'a',
      type: 'file',
      file: 'bar/Basic.base',
      x: 0,
      y: 0,
      width: 500,
      height: 400,
    }
    await withFile(
      page,
      'charts-in-panels-test.canvas',
      JSON.stringify({ nodes: [card], edges: [] }),
      async () => {
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const canvas = document.querySelector('.canvas-node .bases-echarts canvas')
                return canvas instanceof HTMLElement ? canvas.offsetHeight : 0
              }),
            POLL,
          )
          .toBeGreaterThan(300)
      },
    )
  })
})
