import { describe, expect, test } from 'bun:test'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import { buildCoverage, renderCoverageMarkdown } from '../../scripts/vault-gen/gallery/coverage'
import type { GalleryManifest } from '../../scripts/vault-gen/gallery/coverage'
import { categoryDecisions, exampleDecisions } from '../../scripts/vault-gen/gallery/decisions'
import { galleryRecipes } from '../../scripts/vault-gen/gallery/recipes'
import { collectChartViews, screenshotFileName } from '../../scripts/survey-chart-types'

const SCRIPT_PATH = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'scripts',
  'generate-example-vault.ts',
)

async function generate(...args: readonly string[]): Promise<number> {
  return Bun.spawn(['bun', SCRIPT_PATH, '--skip-confirm', ...args], {
    stdout: 'ignore',
    stderr: 'ignore',
  }).exited
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bck-gallery-test-'))
  try {
    await fn(dir)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}

async function readTree(dir: string): Promise<Readonly<Record<string, string>>> {
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true })
  const files = entries
    .filter(entry => entry.isFile())
    .map(entry => path.join(entry.parentPath, entry.name))
    .toSorted()
  return Object.fromEntries(
    await Promise.all(
      files.map(async file => [path.relative(dir, file), await fs.readFile(file, 'utf8')] as const),
    ),
  )
}

const manifest: GalleryManifest = {
  capturedAt: '2026-12-30T00:00:00Z',
  categories: [
    {
      id: 'line',
      name: 'Line',
      examples: [
        { id: 'has-recipe', title: 'Has recipe' },
        { id: 'needs-callback', title: 'Needs callback' },
        { id: 'new-example', title: 'New example' },
      ],
    },
    { id: 'dataset', name: 'Dataset', examples: [{ id: 'has-recipe', title: 'Has recipe' }] },
    { id: 'globe', name: 'Globe', examples: [{ id: 'globe-simple', title: 'Globe' }] },
  ],
}

const [firstRecipe] = galleryRecipes
if (!firstRecipe) {
  throw new Error('expected at least one gallery recipe')
}
const recipe = { ...firstRecipe, id: 'my-recipe', categories: ['line'] }

describe('gallery vault generation', () => {
  test('generates only the selected recipe, with an index that has no other links', async () => {
    await withTempDir(async dir => {
      expect(await generate('--recipe', 'daily-reading', '--out-dir', dir)).toBe(0)

      expect((await fs.readdir(dir)).toSorted()).toEqual(['Directory.md', 'gallery'])
      expect(await fs.readdir(path.join(dir, 'gallery'))).toEqual(['daily-reading'])
      const index = await fs.readFile(path.join(dir, 'Directory.md'), 'utf8')
      expect(index.match(/\[\[[^|]+/g)).toEqual(['[[gallery/daily-reading/daily-reading.base'])
    })
  })

  test('keeps the index entries of recipes that an earlier run generated', async () => {
    await withTempDir(async dir => {
      await generate('--recipe', 'daily-reading', '--out-dir', dir)
      await generate('--recipe', 'monthly-costs', '--out-dir', dir)

      const index = await fs.readFile(path.join(dir, 'Directory.md'), 'utf8')
      expect(index).toContain('[[gallery/daily-reading/daily-reading.base')
      expect(index).toContain('[[gallery/monthly-costs/monthly-costs.base')
    })
  })

  test('generates every recipe in a category and gives the same files each time', async () => {
    await withTempDir(async first => {
      await withTempDir(async second => {
        expect(await generate('--category', 'line', '--out-dir', first)).toBe(0)
        expect(await generate('--category', 'line', '--out-dir', second)).toBe(0)

        expect((await fs.readdir(path.join(first, 'gallery'))).toSorted()).toEqual([
          'daily-reading',
          'reading-by-format',
        ])
        expect(await readTree(first)).toEqual(await readTree(second))
      })
    })
  })

  test('fails and writes nothing for an unknown recipe or category', async () => {
    await withTempDir(async dir => {
      expect(await generate('--recipe', 'no-such-recipe', '--out-dir', dir)).not.toBe(0)
      expect(
        await generate('--recipe', 'daily-reading', '--category', 'nope', '--out-dir', dir),
      ).not.toBe(0)
      expect(await fs.readdir(dir)).toEqual([])
    })
  })

  test('gives each pilot view a stable path and screenshot name, and valid YAML', async () => {
    await withTempDir(async dir => {
      await generate('--category', 'line', '--category', 'bar', '--out-dir', dir)

      const views = collectChartViews(dir)
      expect(views.map(view => [view.chartType, view.baseFile, screenshotFileName(view)])).toEqual([
        [
          'line-chart',
          'gallery/daily-reading/daily-reading.base',
          'gallery-daily-reading--daily-reading-time.webp',
        ],
        [
          'combo-chart',
          'gallery/monthly-costs/monthly-costs.base',
          'gallery-monthly-costs--monthly-costs-and-budget-variance.webp',
        ],
        [
          'echarts',
          'gallery/reading-by-format/reading-by-format.base',
          'gallery-reading-by-format--reading-by-format.webp',
        ],
      ])
    })
  })

  test('keeps a multi-line echartsOption intact in the .base file', async () => {
    await withTempDir(async dir => {
      await generate('--recipe', 'daily-reading', '--out-dir', dir)
      const base = await fs.readFile(
        path.join(dir, 'gallery/daily-reading/daily-reading.base'),
        'utf8',
      )
      expect(Bun.YAML.parse(base)).toMatchObject({
        views: [
          {
            echartsOption: expect.stringContaining('"triggerOn": "none"'),
            filters: { and: ['file.folder == "gallery/daily-reading/notes"'] },
          },
        ],
      })
    })
  })
})

describe('gallery coverage', () => {
  const report = buildCoverage({
    manifest,
    recipes: [{ ...recipe, sourceIds: ['has-recipe'] }],
    exampleDecisions: {
      'needs-callback': { status: 'requires-adapter', reason: 'Uses a callback.' },
    },
    categoryDecisions: { globe: { status: 'deferred', reason: 'Needs GL.' } },
  })

  test('gives each unique example one status, and a reason when it has no recipe', () => {
    expect(report.problems).toEqual([])
    expect(
      report.entries.map(({ id, status, recipes, reason }) => ({ id, status, recipes, reason })),
    ).toEqual([
      { id: 'has-recipe', status: 'generated', recipes: ['my-recipe'], reason: undefined },
      {
        id: 'needs-callback',
        status: 'requires-adapter',
        recipes: [],
        reason: 'Uses a callback.',
      },
      { id: 'new-example', status: 'unreviewed', recipes: [], reason: undefined },
      { id: 'globe-simple', status: 'deferred', recipes: [], reason: 'Needs GL.' },
    ])
    expect(report.entries[0]?.categories).toEqual(['line', 'dataset'])
  })

  test('counts a shared example in each category and once in the total', () => {
    const markdown = renderCoverageMarkdown(manifest, report.entries)
    expect(markdown).toContain('| Line | 1 | 1 | 0 | 1 |')
    expect(markdown).toContain('| Dataset | 1 | 0 | 0 | 0 |')
    expect(markdown).toContain('| **Unique examples** | 1 | 1 | 1 | 1 |')
  })

  test('reports recipes and decisions that do not match the manifest', () => {
    const { problems } = buildCoverage({
      manifest,
      recipes: [{ ...recipe, sourceIds: ['has-recipe', 'typo'], categories: ['line', 'globe'] }],
      exampleDecisions: {
        'removed': { status: 'deferred', reason: 'x' },
        'has-recipe': { status: 'deferred', reason: 'x' },
      },
      categoryDecisions: { gone: { status: 'deferred', reason: 'x' } },
    })
    expect(problems).toEqual([
      'Recipe "my-recipe": source "typo" is not in the manifest.',
      'Recipe "my-recipe": no source example is in category "globe".',
      'Decision for "removed": the example is not in the manifest.',
      'Decision for "has-recipe": the example already has a recipe.',
      'Decision for category "gone": the category is not in the manifest.',
    ])
  })
})

describe('gallery registry', () => {
  test('has unique recipe IDs and a reason for each decision', () => {
    const ids = galleryRecipes.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const decision of [
      ...Object.values(exampleDecisions),
      ...Object.values(categoryDecisions),
    ]) {
      expect(decision.reason.trim()).not.toBe('')
    }
  })
})
