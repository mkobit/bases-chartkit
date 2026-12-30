#!/usr/bin/env bun
// Regenerates the example vault's chart-type directories from
// scripts/vault-gen/registry.ts -- one seeded fast-check Arbitrary per
// chart type, deterministically producing both the backing notes and the
// .base file(s) that read them, so the two can never drift out of sync.
//
// Usage: bun run vault:generate [--chart-type bar] [--recipe daily-reading] [--category line]
import * as path from 'node:path'
import * as readline from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { galleryRecipes } from './vault-gen/gallery/recipes'
import { registry } from './vault-gen/registry'
import { loadRegistry } from './vault-gen/load-registry'
import { writeChartTypeDirectory, writeLoadTestDirectory } from './vault-gen/compiler'
import type { WriteResult } from './vault-gen/compiler'
import { writeDirectoryIndex } from './vault-gen/directory'
import type { ChartExampleSpec } from './vault-gen/spec'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const DEFAULT_VAULT_DIR = path.join(ROOT_DIR, 'bases-chartkit-example-vault')

// Fixed rather than wall-clock time, so a bare `bun run vault:generate`
// reproduces byte-for-byte the same output and gives clean `git diff`s.
const DEFAULT_SEED = 20_260_722

interface CliOptions {
  readonly seed: number
  // Registry chart types to generate. Undefined selects all of them.
  readonly chartType?: readonly string[] | undefined
  readonly dryRun: boolean
  readonly skipConfirm: boolean
  readonly load: boolean
  readonly outDir?: string | undefined
}

function resolveSpecs(
  specs: readonly ChartExampleSpec[],
  chartTypeFilter: readonly string[] | undefined,
): readonly ChartExampleSpec[] {
  if (!chartTypeFilter || chartTypeFilter.length === 0) {
    return specs
  }
  const requested = new Set(chartTypeFilter)
  return specs.filter(spec => requested.has(spec.chartType))
}

// Turns --recipe and --category into the registry chart types that they select.
function selectRecipeChartTypes(
  recipeIds: readonly string[],
  categoryIds: readonly string[],
): readonly string[] {
  const unmatched = [
    ...recipeIds.filter(id => !galleryRecipes.some(recipe => recipe.id === id)),
    ...categoryIds.filter(id => !galleryRecipes.some(recipe => recipe.categories.includes(id))),
  ]
  if (unmatched.length > 0) {
    throw new Error(
      `No gallery recipe matches: ${unmatched.join(', ')}. Recipes: ${galleryRecipes.map(recipe => recipe.id).join(', ')}`,
    )
  }
  return galleryRecipes
    .filter(
      recipe =>
        recipeIds.includes(recipe.id) || recipe.categories.some(id => categoryIds.includes(id)),
    )
    .map(recipe => recipe.spec.chartType)
}

async function confirmAction(promptText: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question(`${promptText} [y/N]: `)
  rl.close()
  return answer.trim().toLowerCase() === 'y'
}

function printPlan(
  specs: readonly ChartExampleSpec[],
  seed: number,
  outDir: string,
  load: boolean,
): void {
  console.log(`Seed: ${seed}`)
  console.log(`Output directory: ${outDir}`)
  if (load) {
    console.log('Target layout: <chart-type>/load/{Load.base, Load.md, data/*.md}')
  }
  console.log(`Chart types (${specs.length}): ${specs.map(s => s.chartType).join(', ')}`)
}

function printResults(results: readonly WriteResult[], durationMs: number): void {
  console.log('\nGeneration Summary:')
  for (const result of results) {
    console.log(
      `- ${result.chartType}: ${result.noteCount} note(s), ${result.baseFileCount} .base file(s)`,
    )
  }
  const totalNotes = results.reduce((sum, r) => sum + r.noteCount, 0)
  console.log(
    `\nTotal: ${results.length} chart type(s), ${totalNotes} note(s) in ${durationMs.toFixed(0)}ms`,
  )
}

async function main(options: CliOptions): Promise<void> {
  const activeRegistry = options.load ? loadRegistry : registry
  const outDir = options.outDir ?? DEFAULT_VAULT_DIR
  const specs = resolveSpecs(activeRegistry, options.chartType)

  if (specs.length === 0) {
    console.error(
      `No chart types matched --chart-type filter: ${(options.chartType ?? []).join(', ')}`,
    )
    process.exit(1)
  }

  printPlan(specs, options.seed, outDir, options.load)

  if (options.dryRun) {
    console.log('\n--dry-run: no files written.')
    return
  }

  if (!options.skipConfirm) {
    const scope = options.load
      ? `${specs.length} load-test director${specs.length === 1 ? 'y' : 'ies'} (<chart-type>/load/)`
      : `${specs.length} chart-type director${specs.length === 1 ? 'y' : 'ies'}`
    const confirmed = await confirmAction(
      `This will clear and regenerate ${scope} under ${outDir}. Continue?`,
    )
    if (!confirmed) {
      console.log('Aborted.')
      return
    }
  }

  const startedAt = performance.now()
  const results = options.load
    ? await Promise.all(specs.map(spec => writeLoadTestDirectory(spec, options.seed, outDir)))
    : await Promise.all(specs.map(spec => writeChartTypeDirectory(spec, options.seed, outDir)))

  // Only rebuild Directory.md for standard vault generation so --load never
  // mutates the shared example vault's index or Basic examples.
  if (!options.load) {
    await writeDirectoryIndex(activeRegistry, outDir)
  }
  const durationMs = performance.now() - startedAt

  printResults(results, durationMs)
}

function printHelp(): void {
  console.log(`Usage: generate-example-vault [options]

Regenerate the example vault's chart-type directories from scripts/vault-gen/registry.ts

Options:
  -s, --seed <number>    Seed for deterministic generation (default: ${DEFAULT_SEED})
  --chart-type <slug>    Restrict to one chart-type directory (repeatable)
  --recipe <id>          Restrict to one ECharts gallery recipe (repeatable)
  --category <id>        Restrict to gallery recipes in one gallery category (repeatable)
  --dry-run              Print the plan without writing any files
  -y, --skip-confirm     Skip the confirmation prompt
  --load                 Generate opt-in load-test examples under <chart-type>/load/
  --out-dir <path>       Override the output vault directory (default: ${DEFAULT_VAULT_DIR})
  -h, --help             Display help for command`)
}

function parseCliOptions(argv: readonly string[]): CliOptions | undefined {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      'seed': { type: 'string', short: 's' },
      'chart-type': { type: 'string', multiple: true },
      'recipe': { type: 'string', multiple: true },
      'category': { type: 'string', multiple: true },
      'dry-run': { type: 'boolean', default: false },
      'skip-confirm': { type: 'boolean', short: 'y', default: false },
      'load': { type: 'boolean', default: false },
      'out-dir': { type: 'string' },
      'help': { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  })

  if (values.help) {
    printHelp()
    return undefined
  }

  const seed = values.seed === undefined ? DEFAULT_SEED : Number(values.seed)
  if (!Number.isFinite(seed)) {
    throw new Error(`Invalid --seed value: "${values.seed}". Expected a finite number.`)
  }

  const chartTypes = [
    ...(values['chart-type'] ?? []),
    ...selectRecipeChartTypes(values.recipe ?? [], values.category ?? []),
  ]

  return {
    seed,
    chartType: chartTypes.length > 0 ? chartTypes : undefined,
    dryRun: values['dry-run'],
    skipConfirm: values['skip-confirm'],
    load: values.load,
    outDir: values['out-dir'],
  }
}

const options = parseCliOptions(process.argv.slice(2))
if (options !== undefined) {
  main(options).catch((error: unknown) => {
    console.error(
      'Fatal error in generate-example-vault:',
      error instanceof Error ? error.message : String(error),
    )
    process.exit(1)
  })
}
