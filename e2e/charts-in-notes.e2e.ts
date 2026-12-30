import { test, expect } from './fixtures/obsidian'
import type { ObsidianPageObject } from './fixtures/obsidian'
import { evaluateObsidian, VAULT_INDEXED_POLL_TIMEOUT_MS } from './helpers/evaluate'

const NOTE_PATH = 'charts-in-notes-test.md'

const baseBlock = (height?: string) =>
  [
    '```base',
    'views:',
    '  - type: bar-chart',
    '    name: Department spend',
    '    xAxisProp: note.Department',
    '    yAxisProp: note.Spend',
    ...(height === undefined ? [] : [`    height: "${height}"`]),
    '    filters:',
    '      and:',
    '        - file.folder == "bar/notes"',
    '```',
  ].join('\n')

async function openNote(
  page: ObsidianPageObject,
  content: string,
  mode: 'source' | 'preview',
): Promise<void> {
  await evaluateObsidian(
    page,
    async (app, args: { path: string; content: string; mode: string }) => {
      await new Promise<void>(resolve => {
        app.workspace.onLayoutReady(() => resolve())
      })
      const file = await app.vault.create(args.path, args.content)
      await app.workspace.getLeaf('tab').openFile(file, { state: { mode: args.mode } })
    },
    { path: NOTE_PATH, content, mode },
  )
}

async function closeNote(page: ObsidianPageObject): Promise<void> {
  await evaluateObsidian(
    page,
    async (app, path: string) => {
      app.workspace.getLeavesOfType('markdown').forEach(leaf => leaf.detach())
      const file = app.vault.getFileByPath(path)
      if (file) {
        await app.fileManager.trashFile(file)
      }
    },
    NOTE_PATH,
  )
}

const readCanvasHeights = (page: ObsidianPageObject): Promise<readonly number[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('.markdown-preview-view, .markdown-source-view')).flatMap(
      view =>
        Array.from(view.querySelectorAll('.bases-echarts canvas'), canvas =>
          Math.round(canvas.getBoundingClientRect().height),
        ).filter(height => height > 0),
    ),
  )

test.describe('charts in Markdown notes', () => {
  for (const { name, content, mode } of [
    { name: 'a base code block in reading view', content: baseBlock(), mode: 'preview' },
    {
      name: 'a base code block in live preview',
      content: `The cursor is here.\n\n${baseBlock()}\n`,
      mode: 'source',
    },
    {
      name: 'an embedded view of a base file',
      content: '![[bar/Basic.base#Department spend]]',
      mode: 'preview',
    },
  ] as const) {
    test(`draws ${name} at a readable height`, async ({ obsidianPage: { page } }) => {
      try {
        await openNote(page, content, mode)
        await expect
          .poll(async () => Math.max(0, ...(await readCanvasHeights(page))), {
            timeout: VAULT_INDEXED_POLL_TIMEOUT_MS,
          })
          .toBeGreaterThanOrEqual(250)
      } finally {
        await closeNote(page)
      }
    })
  }

  test('uses the height option of the view', async ({ obsidianPage: { page } }) => {
    try {
      await openNote(page, baseBlock('320px'), 'preview')
      await expect
        .poll(() => readCanvasHeights(page), { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS })
        .toEqual([320])
    } finally {
      await closeNote(page)
    }
  })
})
