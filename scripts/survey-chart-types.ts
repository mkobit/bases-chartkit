#!/usr/bin/env bun
// Manual dev tool (not part of the CI e2e suite). Launches a single Obsidian
// instance, sweeps every chart view across every `.base` file in the example
// vault using Bun.YAML directly, and screenshots each one for use in
// docs/chart-types.md.
//
// Run via `bun run docs:screenshots:docs` / `bun run docs:screenshots:docs:headless`
// to capture only the `.webp` views embedded in `docs/chart-types.md` and `README.md`
// into `docs/images/chart-types/`. Full sweeps (`bun run docs:screenshots` /
// `bun run docs:screenshots:dark`) write to `.test-output/chart-types-light/` and
// `.test-output/chart-types-dark/` so they never dirty tracked docs screenshots.
import * as fs from 'node:fs'
import * as fsp from 'node:fs/promises'
import * as path from 'node:path'
import { parseArgs } from 'node:util'
import * as R from 'remeda'
import type { ViewMode } from '../shared/appearance'
import { connectCdp } from '../e2e/cdp/client'
import { createObsidianPage } from '../e2e/fixtures/obsidian'
import type { ObsidianPage } from '../e2e/fixtures/obsidian'
import { evaluateObsidian, waitForChartSettled, waitForVaultIndexed } from '../e2e/helpers/evaluate'
import { launchObsidianForSuite, stopObsidian, waitForCdpReady } from './run-e2e'

type SurveyPage = ObsidianPage['page']

export const ROOT_DIR = path.resolve(import.meta.dirname, '..')
export const VAULT_DIR = path.join(ROOT_DIR, 'bases-chartkit-example-vault')

interface BaseView {
  readonly type: string
  readonly name: string
}

export interface ChartViewEntry {
  readonly baseFile: string
  readonly viewName: string
  readonly chartType: string
}

export interface ResolvedSurveyTheme {
  readonly theme: ViewMode | undefined
  readonly outputDir: string
  readonly warning?: string
}

export type ScreenshotFormat = 'png' | 'webp'

export const DEFAULT_SCREENSHOT_FORMAT: ScreenshotFormat = 'webp'
export const DEFAULT_WEBP_QUALITY = 90

// SURVEY_THEME=dark switches both the launched Obsidian instance's color
// scheme and the output directory -- set by the docs:screenshots:dark(:headless)
// npm scripts, unset (light) by the plain docs:screenshots(:headless) ones.
// Full surveys always write under .test-output/; --docs-only targets
// docs/images/chart-types directly.
export function resolveSurveyTheme(
  rawSurveyTheme: string | undefined = process.env['SURVEY_THEME'],
  rootDir: string = ROOT_DIR,
  docsOnly = false,
  outputPrefix = 'chart-types',
): ResolvedSurveyTheme {
  const warning =
    !docsOnly && rawSurveyTheme !== undefined && rawSurveyTheme !== 'dark'
      ? `[survey-chart-types] SURVEY_THEME=${rawSurveyTheme} is not "dark"; falling back to light mode\n`
      : undefined
  const theme: ViewMode | undefined = !docsOnly && rawSurveyTheme === 'dark' ? 'dark' : undefined
  const outputDir = docsOnly
    ? path.join(rootDir, 'docs', 'images', 'chart-types')
    : theme === 'dark'
      ? path.join(rootDir, '.test-output', `${outputPrefix}-dark`)
      : path.join(rootDir, '.test-output', `${outputPrefix}-light`)
  return {
    theme,
    outputDir,
    ...(warning !== undefined ? { warning } : {}),
  }
}

const DOC_IMAGE_PATTERN = /images\/chart-types\/([a-z0-9-]+)\.(?:webp|png)/g

/**
 * Extracts the unique set of chart screenshot stems (without extension)
 * embedded in markdown doc files such as `docs/chart-types.md` and `README.md`.
 */
export function extractDocImageStems(docContents: ReadonlyArray<string>): ReadonlySet<string> {
  const stems = docContents.flatMap(content =>
    Array.from(content.matchAll(DOC_IMAGE_PATTERN), match => match[1]).filter(
      (stem): stem is string => stem !== undefined,
    ),
  )
  return new Set(stems)
}

/**
 * Reads `docs/chart-types.md` and `README.md` under `rootDir` and returns the
 * unique set of chart screenshot stems referenced by those docs.
 */
export function collectDocImageStems(rootDir: string = ROOT_DIR): ReadonlySet<string> {
  const docPaths = [path.join(rootDir, 'docs', 'chart-types.md'), path.join(rootDir, 'README.md')]
  const contents = docPaths
    .filter(docPath => fs.existsSync(docPath))
    .map(docPath => fs.readFileSync(docPath, 'utf8'))
  return extractDocImageStems(contents)
}

/**
 * Filters chart views to those whose filename stem appears in `docStems`, and
 * reports any referenced stems that have no matching vault view.
 */
export function filterDocsViews(
  entries: ReadonlyArray<ChartViewEntry>,
  docStems: ReadonlySet<string>,
): {
  readonly matched: ReadonlyArray<ChartViewEntry>
  readonly missingStems: ReadonlyArray<string>
} {
  const matched = entries.filter(entry => docStems.has(screenshotFileStem(entry)))
  const matchedStems = new Set(matched.map(screenshotFileStem))
  const missingStems = Array.from(docStems)
    .filter(stem => !matchedStems.has(stem))
    .toSorted((a, b) => a.localeCompare(b))
  return { matched, missingStems }
}

// fs.readdirSync's recursive:true overload types its result as
// `string[] | NonSharedBuffer[]` (the Buffer branch only actually occurs
// when `encoding: 'buffer'` is passed, which it isn't here) -- this guard
// proves the string branch without a cast.
const isEntryName = (entry: string | Buffer): entry is string => typeof entry === 'string'

const isBaseView = (value: unknown): value is BaseView => {
  if (value === null || typeof value !== 'object') {
    return false
  }
  return (
    'type' in value &&
    'name' in value &&
    typeof value.type === 'string' &&
    typeof value.name === 'string'
  )
}

// Narrows the parsed YAML document down to its `views` array without casting
// -- Bun.YAML.parse returns `unknown`, so this is the boundary that proves
// `views` exists and is an array before any element-level narrowing happens.
const getViews = (parsed: unknown): ReadonlyArray<unknown> => {
  if (
    parsed === null ||
    typeof parsed !== 'object' ||
    !('views' in parsed) ||
    !Array.isArray(parsed.views)
  ) {
    return []
  }
  return parsed.views
}

/**
 * Collects chart view entries across every `.base` file in the vault directory
 * using `Bun.YAML.parse`.
 */
export function collectChartViews(vaultDir: string = VAULT_DIR): ReadonlyArray<ChartViewEntry> {
  const baseFiles = R.pipe(
    fs.readdirSync(vaultDir, { recursive: true }),
    R.filter(isEntryName),
    R.filter(name => name.endsWith('.base')),
    R.sort((a, b) => a.localeCompare(b)),
  )

  return R.pipe(
    baseFiles,
    R.flatMap(baseFile => {
      const raw = fs.readFileSync(path.join(vaultDir, baseFile), 'utf8')
      const parsed = Bun.YAML.parse(raw)
      return R.pipe(
        getViews(parsed),
        R.filter(isBaseView),
        R.map(view => ({ baseFile, viewName: view.name, chartType: view.type })),
      )
    }),
  )
}

export const kebabSlug = (value: string): string =>
  value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')

// Drops any middle path segment(s) -- for a multi-variant chart type,
// baseFile looks like "effect-scatter/sized-by-population/Sized-By-
// Population.base": the middle "sized-by-population" directory is always
// just the file stem lowercased (see scripts/vault-gen/spec.ts's
// variantRelativePath), so keeping it would kebab-slug to a redundant
// "effect-scatter-sized-by-population-sized-by-population". Single-variant
// chart types have no middle segment, so first === last and this is a no-op.
export const baseFileSlug = (baseFile: string): string => {
  const parts = baseFile.replace(/\.base$/, '').split('/')
  const first = parts[0]
  if (first === undefined) {
    return kebabSlug(baseFile)
  }
  const last = parts[parts.length - 1] ?? first
  return kebabSlug(first === last ? first : `${first}-${last}`)
}

export const screenshotFileStem = (entry: ChartViewEntry): string => {
  const baseSlug = baseFileSlug(entry.baseFile)
  const viewSlug = kebabSlug(entry.viewName)
  return `${baseSlug}--${viewSlug}`
}

export const screenshotFileName = (
  entry: ChartViewEntry,
  format: ScreenshotFormat = DEFAULT_SCREENSHOT_FORMAT,
): string => `${screenshotFileStem(entry)}.${format}`

export interface CaptureResult {
  readonly entry: ChartViewEntry
  readonly fileName: string
  readonly ok: boolean
  readonly error?: string
}

// Per-view budget for the whole setViewState-render-screenshot sequence.
// `page.evaluate` (which `evaluateObsidian` wraps) has no built-in timeout --
// if a chart type's onload hangs the renderer instead of throwing, the
// `await` would otherwise block indefinitely with nothing left to catch it.
// Racing against this per-view timeout keeps one stuck view from stalling
// the rest of the sweep.
export const PER_VIEW_TIMEOUT_MS = 45_000
export const CANVAS_MOUNT_TIMEOUT_MS = 30_000

// The ripple never stops, so the survey freezes it at a fixed phase.
const RIPPLE_CHART_TYPE = 'effect-scatter-chart'
const RIPPLE_FREEZE_AFTER_MS = 2_000

function fail(message: string): never {
  throw new Error(message)
}

async function timeoutAfter(ms: number, label: string): Promise<never> {
  await Bun.sleep(ms)
  fail(`timed out after ${ms}ms waiting on: ${label}`)
}

async function waitForCanvasPresent(
  page: SurveyPage,
  timeoutMs: number = CANVAS_MOUNT_TIMEOUT_MS,
): Promise<void> {
  const startTime = Temporal.Now.instant().epochMilliseconds
  const deadline = startTime + timeoutMs

  const poll = async (): Promise<void> => {
    const count = await page.locator('.bases-echarts canvas').count()
    if (count > 0) {
      return
    }
    const now = Temporal.Now.instant().epochMilliseconds
    if (now >= deadline) {
      fail(`Timed out after ${timeoutMs}ms waiting for .bases-echarts canvas`)
    }
    await Bun.sleep(100)
    return poll()
  }

  return poll()
}

interface CanvasBounds {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * Queries the bounding rectangle of the first `.bases-echarts canvas` element
 * and captures a clipped screenshot via CDP (WebP quality 90 by default).
 */
export async function captureCanvasScreenshot(
  page: SurveyPage,
  outputPath: string,
  format: ScreenshotFormat = DEFAULT_SCREENSHOT_FORMAT,
  quality: number = DEFAULT_WEBP_QUALITY,
): Promise<void> {
  const bounds = await page.evaluate<CanvasBounds | null>(() => {
    const el = document.querySelector('.bases-echarts canvas')
    if (!el) {
      return null
    }
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      return null
    }
    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    }
  })

  if (bounds === null) {
    fail('Could not determine bounding rectangle for .bases-echarts canvas')
  }

  const buffer = await page.screenshot({
    format,
    ...(format === 'webp' ? { quality } : {}),
    clip: {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      scale: 1,
    },
  })

  await fsp.writeFile(outputPath, buffer)
}

/**
 * Renders one (file, view) pair on the shared leaf and screenshots its chart
 * canvas. Wrapped in a try/catch so one view that fails to render doesn't
 * abort the rest of the sweep.
 */
export async function captureView(
  page: SurveyPage,
  entry: ChartViewEntry,
  outputDir: string,
  perViewTimeoutMs: number = PER_VIEW_TIMEOUT_MS,
  format: ScreenshotFormat = DEFAULT_SCREENSHOT_FORMAT,
): Promise<CaptureResult> {
  const fileName = screenshotFileName(entry, format)
  try {
    await Promise.race([
      (async () => {
        // Reuses the single tab opened before the loop started: getLeaf(false)
        // returns an existing navigable leaf rather than creating a new one
        // (unlike getLeaf('tab'), which always opens a fresh tab -- calling
        // that once per view would leak 36 tabs over the sweep).
        await evaluateObsidian(
          page,
          async (app, args: { path: string; viewName: string }) => {
            const leaf = app.workspace.getLeaf(false)
            await leaf.setViewState({
              type: 'bases',
              state: { file: args.path, viewName: args.viewName },
              active: true,
            })
          },
          { path: entry.baseFile, viewName: entry.viewName },
        )

        await waitForCanvasPresent(page)

        const status = await waitForChartSettled(
          page,
          { path: entry.baseFile, viewName: entry.viewName },
          entry.chartType === RIPPLE_CHART_TYPE
            ? { freezeRippleAfterMs: RIPPLE_FREEZE_AFTER_MS }
            : {},
        )
        if (status === 'missing') {
          fail('The requested view did not show a chart')
        }
        if (status === 'animating') {
          fail('The chart did not stop drawing')
        }

        await captureCanvasScreenshot(page, path.join(outputDir, fileName), format)
      })(),
      timeoutAfter(perViewTimeoutMs, `${entry.baseFile} :: ${entry.viewName}`),
    ])

    process.stderr.write(`[survey-chart-types] ok: ${entry.baseFile} :: ${entry.viewName}\n`)
    return { entry, fileName, ok: true }
  } catch (error: unknown) {
    await fsp.rm(path.join(outputDir, fileName), { force: true })
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(
      `[survey-chart-types] failed to capture "${entry.viewName}" (${entry.baseFile}, type=${entry.chartType}): ${message}\n`,
    )
    return { entry, fileName, ok: false, error: message }
  }
}

export type SurveyRunDeps = Readonly<{
  docsOnly?: boolean
  // Vault to capture. Screenshots of a vault other than the example vault go to
  // a separate output directory, so they never replace a full survey.
  vaultDir?: string
  format?: ScreenshotFormat
}> &
  Readonly<{
    resolveTheme?: () => ResolvedSurveyTheme
    collectViews?: () => ReadonlyArray<ChartViewEntry>
    collectDocStems?: () => ReadonlySet<string>
    captureEntry?: (entry: ChartViewEntry, outputDir: string) => Promise<CaptureResult>
    writeStderr?: (message: string) => void
  }>

/**
 * Clears any pre-existing files in `outputDir` and recreates the directory so
 * stale screenshots from earlier runs cannot survive partial or failed sweeps.
 */
export function prepareOutputDir(outputDir: string): void {
  fs.rmSync(outputDir, { recursive: true, force: true })
  fs.mkdirSync(outputDir, { recursive: true })
}

async function captureAllSequential(
  entries: ReadonlyArray<ChartViewEntry>,
  outputDir: string,
  captureEntry: (entry: ChartViewEntry, outputDir: string) => Promise<CaptureResult>,
): Promise<ReadonlyArray<CaptureResult>> {
  // Sequential by design: one Obsidian instance, one workspace leaf, reused
  // across all views. Reduce-over-a-promise chains each capture after the
  // previous one settles, appending immutably instead of mutating an
  // accumulator array.
  return entries.reduce(async (accPromise, entry) => {
    const acc = await accPromise
    const result = await captureEntry(entry, outputDir)
    return [...acc, result]
  }, Promise.resolve<ReadonlyArray<CaptureResult>>([]))
}

async function captureAllWithObsidian(
  entries: ReadonlyArray<ChartViewEntry>,
  outputDir: string,
  theme: ViewMode | undefined,
  format: ScreenshotFormat,
  vaultDir: string,
): Promise<ReadonlyArray<CaptureResult>> {
  const launched = await launchObsidianForSuite(
    {
      name: theme === 'dark' ? 'dark' : 'standard',
      theme,
      files: [],
    },
    { vaultPath: vaultDir },
  )

  try {
    await waitForCdpReady(launched.port, launched.proc)
    const client = await connectCdp(launched.port)

    try {
      const page = createObsidianPage(client)

      // Waits for the workspace to finish loading, then opens the single tab
      // that every subsequent capture reuses via getLeaf(false) (see captureView).
      await evaluateObsidian(page, async app => {
        await new Promise<void>(resolve => {
          app.workspace.onLayoutReady(() => resolve())
        })
        app.workspace.getLeaf('tab')
      })

      // onLayoutReady alone doesn't mean the vault has finished indexing --
      // Obsidian keeps an "Indexing vault..." status banner visible at the top
      // of the window while metadataCache resolution catches up. Waiting it
      // out here, once, before the sweep starts, keeps that banner off of
      // every capture.
      await waitForVaultIndexed(page)

      return await captureAllSequential(entries, outputDir, (entry, dir) =>
        captureView(page, entry, dir, PER_VIEW_TIMEOUT_MS, format),
      )
    } finally {
      await client.close()
    }
  } finally {
    launched.removeSignalHandlers()
    await stopObsidian(launched.proc, launched.configDir, launched.vault)
  }
}

/**
 * Launches Obsidian, waits for workspace layout and vault indexing, and
 * captures screenshots for all chart views sequentially. Returns nonzero if
 * any expected capture fails or if no chart views are found.
 */
export async function runSurvey(deps: SurveyRunDeps = {}): Promise<number> {
  const writeStderr = deps.writeStderr ?? (message => process.stderr.write(message))
  const docsOnly = deps.docsOnly ?? false
  const vaultDir = deps.vaultDir ?? VAULT_DIR
  const format = deps.format ?? DEFAULT_SCREENSHOT_FORMAT
  const { theme, outputDir, warning } = (
    deps.resolveTheme ??
    (() =>
      resolveSurveyTheme(
        process.env['SURVEY_THEME'],
        ROOT_DIR,
        docsOnly,
        vaultDir === VAULT_DIR ? 'chart-types' : 'custom-vault',
      ))
  )()
  if (warning !== undefined) {
    writeStderr(warning)
  }

  const allEntries = (deps.collectViews ?? (() => collectChartViews(vaultDir)))()
  const entries = docsOnly
    ? (() => {
        const docStems = (deps.collectDocStems ?? collectDocImageStems)()
        const { matched, missingStems } = filterDocsViews(allEntries, docStems)
        if (missingStems.length > 0) {
          writeStderr(
            `[survey-chart-types] warning: doc image stems without matching vault views: ${missingStems.join(', ')}\n`,
          )
        }
        return matched
      })()
    : allEntries

  prepareOutputDir(outputDir)

  if (entries.length === 0) {
    writeStderr('[survey-chart-types] no chart views found to capture\n')
    return 1
  }

  const results =
    deps.captureEntry !== undefined
      ? await captureAllSequential(entries, outputDir, deps.captureEntry)
      : await captureAllWithObsidian(entries, outputDir, theme, format, vaultDir)

  const succeeded = results.filter(r => r.ok && fs.existsSync(path.join(outputDir, r.fileName)))
  const failed = results.filter(r => !r.ok || !fs.existsSync(path.join(outputDir, r.fileName)))

  writeStderr(`[survey-chart-types] captured ${succeeded.length}/${entries.length} screenshots\n`)
  if (failed.length > 0) {
    writeStderr('[survey-chart-types] failures:\n')
    failed.forEach(failure => {
      writeStderr(
        `  - ${failure.entry.baseFile} :: ${failure.entry.viewName} (type=${failure.entry.chartType}): ${failure.error ?? 'missing output file'}\n`,
      )
    })
  }

  return failed.length === 0 && succeeded.length === entries.length ? 0 : 1
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      'docs-only': { type: 'boolean', default: false },
      'vault': { type: 'string' },
    },
  })
  if (values['docs-only'] && values.vault !== undefined) {
    throw new Error('--docs-only captures the example vault. Do not combine it with --vault.')
  }
  const exitCode = await runSurvey({
    docsOnly: values['docs-only'],
    ...(values.vault === undefined ? {} : { vaultDir: path.resolve(values.vault) }),
  })
  process.exit(exitCode)
}

if (import.meta.main) {
  main().catch((err: unknown) => {
    console.error(
      'Fatal error in survey-chart-types:',
      err instanceof Error ? err.message : String(err),
    )
    process.exit(1)
  })
}
