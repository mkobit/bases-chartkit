import { describe, expect, test } from 'bun:test'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import * as fc from 'fast-check'
import { writeChartTypeDirectory } from '../../scripts/vault-gen/compiler'
import { defineGalleryRecipe } from '../../scripts/vault-gen/gallery/recipe'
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

        const lineRecipes = galleryRecipes.filter(recipe => recipe.categories.includes('line'))
        expect((await fs.readdir(path.join(first, 'gallery'))).toSorted()).toEqual(
          lineRecipes.map(recipe => recipe.id).toSorted(),
        )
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

  test('gives each recipe one view with a stable path and screenshot name, and valid YAML', async () => {
    await withTempDir(async dir => {
      const categories = new Set(galleryRecipes.flatMap(recipe => recipe.categories))
      expect(
        await generate(...[...categories].flatMap(id => ['--category', id]), '--out-dir', dir),
      ).toBe(0)

      const views = collectChartViews(dir)
      expect(views.map(view => view.baseFile)).toEqual(
        galleryRecipes.map(recipe => `gallery/${recipe.id}/${recipe.id}.base`).toSorted(),
      )
      expect(new Set(views.map(view => screenshotFileName(view))).size).toBe(views.length)
      expect(views).toContainEqual({
        chartType: 'line-chart',
        baseFile: 'gallery/daily-reading/daily-reading.base',
        viewName: 'Daily reading time',
      })
      expect(
        views
          .filter(view => view.viewName === 'Daily reading time')
          .map(view => screenshotFileName(view)),
      ).toEqual(['gallery-daily-reading--daily-reading-time.webp'])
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

describe('gallery recipe assets', () => {
  test('writes the assets of a recipe, and a second run gives the same files', async () => {
    const recipe = defineGalleryRecipe({
      id: 'asset-example',
      sourceIds: ['map-usa'],
      categories: ['map'],
      description: 'Recipe with a region file',
      notePrefix: 'Region',
      view: {
        viewName: 'Regions',
        viewType: 'map',
        propBindings: { regionProp: 'note.region' },
        literalOptions: { mapFile: 'gallery/asset-example/assets/regions.geo.json' },
      },
      assets: { 'regions.geo.json': '{"type":"FeatureCollection","features":[]}' },
      arbitrary: fc.constant('North'),
      toRows: region => [{ region }],
    })

    await withTempDir(async dir => {
      await writeChartTypeDirectory(recipe.spec, 1, dir)
      const first = await readTree(dir)
      await writeChartTypeDirectory(recipe.spec, 1, dir)

      expect(Object.keys(first)).toEqual([
        'gallery/asset-example/asset-example.base',
        'gallery/asset-example/assets/regions.geo.json',
        'gallery/asset-example/notes/Region-0.md',
      ])
      expect(first['gallery/asset-example/assets/regions.geo.json']).toBe(
        '{"type":"FeatureCollection","features":[]}',
      )
      expect(await readTree(dir)).toEqual(first)
    })
  })
})

describe('gallery registry', () => {
  test('has unique recipe IDs', () => {
    const ids = galleryRecipes.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('uses each gallery example in one recipe only', () => {
    const sourceIds = galleryRecipes.flatMap(item => item.sourceIds)
    expect(new Set(sourceIds).size).toBe(sourceIds.length)
  })
})
