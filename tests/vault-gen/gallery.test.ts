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

        expect((await fs.readdir(path.join(first, 'gallery'))).toSorted()).toEqual([
          'air-quality-bands',
          'daily-reading',
          'reading-by-format',
          'room-temperature-limits',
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

  test('gives each gallery view a stable path and screenshot name, and valid YAML', async () => {
    await withTempDir(async dir => {
      const categories = [
        'line',
        'bar',
        'candlestick',
        'chord',
        'dataset',
        'map',
        'matrix',
        'pie',
        'sankey',
        'treemap',
      ]
      expect(
        await generate(...categories.flatMap(id => ['--category', id]), '--out-dir', dir),
      ).toBe(0)

      const views = collectChartViews(dir)
      expect(views.map(view => [view.chartType, view.baseFile, screenshotFileName(view)])).toEqual([
        [
          'echarts',
          'gallery/air-quality-bands/air-quality-bands.base',
          'gallery-air-quality-bands--air-quality-bands.webp',
        ],
        [
          'pie-chart',
          'gallery/collection-by-genre/collection-by-genre.base',
          'gallery-collection-by-genre--collection-by-genre.webp',
        ],
        [
          'line-chart',
          'gallery/daily-reading/daily-reading.base',
          'gallery-daily-reading--daily-reading-time.webp',
        ],
        [
          'echarts',
          'gallery/habit-correlation/habit-correlation.base',
          'gallery-habit-correlation--habit-correlation.webp',
        ],
        [
          'map-chart',
          'gallery/library-visits/library-visits.base',
          'gallery-library-visits--library-visits-by-district.webp',
        ],
        [
          'combo-chart',
          'gallery/monthly-costs/monthly-costs.base',
          'gallery-monthly-costs--monthly-costs-and-budget-variance.webp',
        ],
        [
          'echarts',
          'gallery/price-and-volume/price-and-volume.base',
          'gallery-price-and-volume--price-and-trade-volume.webp',
        ],
        [
          'echarts',
          'gallery/reading-by-format/reading-by-format.base',
          'gallery-reading-by-format--reading-by-format.webp',
        ],
        [
          'line-chart',
          'gallery/room-temperature-limits/room-temperature-limits.base',
          'gallery-room-temperature-limits--room-temperature-limits.webp',
        ],
        [
          'stacked-bar-chart',
          'gallery/scheduled-hours/scheduled-hours.base',
          'gallery-scheduled-hours--changes-to-scheduled-hours.webp',
        ],
        [
          'echarts',
          'gallery/sleep-and-exercise-matrix/sleep-and-exercise-matrix.base',
          'gallery-sleep-and-exercise-matrix--sleep-and-exercise-matrix.webp',
        ],
        [
          'echarts',
          'gallery/spending-by-year/spending-by-year.base',
          'gallery-spending-by-year--spending-by-year.webp',
        ],
        [
          'treemap-chart',
          'gallery/storage-by-folder/storage-by-folder.base',
          'gallery-storage-by-folder--storage-by-folder.webp',
        ],
        [
          'echarts',
          'gallery/tasks-by-effort-and-score/tasks-by-effort-and-score.base',
          'gallery-tasks-by-effort-and-score--tasks-by-effort-and-score.webp',
        ],
        [
          'chord-chart',
          'gallery/visits-between-districts/visits-between-districts.base',
          'gallery-visits-between-districts--visits-between-districts.webp',
        ],
        [
          'sankey-chart',
          'gallery/work-requests-by-stage/work-requests-by-stage.base',
          'gallery-work-requests-by-stage--work-requests-by-stage.webp',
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
})
