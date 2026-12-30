import type { Dirent } from 'node:fs'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import * as R from 'remeda'
import { createNote } from './note'
import { writeNoteToVault } from './vault'
import type { NoteDefinition } from './schema'
import { buildBaseFileYaml } from './base-file-serializer'
import { variantRelativePath } from './spec'
import type { ChartExampleSpec, ChartVariantSpec } from './spec'

function padIndex(index: number, total: number): string {
  const width = String(total - 1).length
  return String(index).padStart(width, '0')
}

function baseFilePath(vaultRoot: string, chartType: string, variant: ChartVariantSpec): string {
  return path.join(vaultRoot, variantRelativePath(chartType, variant))
}

function buildNotes(spec: ChartExampleSpec, seed: number): readonly NoteDefinition[] {
  const rows = spec.sampleRows(seed)

  return rows.map((frontmatter, index) =>
    createNote(
      path.join(spec.chartType, 'notes', `${spec.notePrefix}-${padIndex(index, rows.length)}.md`),
      frontmatter,
    ),
  )
}

function isNodeErrorWithCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code
}

async function readExistingEntries(targetDir: string): Promise<readonly Dirent[] | undefined> {
  try {
    return await fs.readdir(targetDir, { withFileTypes: true })
  } catch (error) {
    if (isNodeErrorWithCode(error, 'ENOENT')) {
      return undefined
    }
    throw error
  }
}

// Replaces everything under the target chart-type directory except a top-level
// `assets/` subfolder -- swapping the whole tree (rather than picking off
// notes/ and top-level .base files individually) is what actually cleans up a
// variant's slugged subdirectory if a prior generation left one behind under a
// name the current spec no longer uses. `assets/` is excluded when the spec has
// no `assets` of its own, because it then holds static, hand-authored files
// that nothing regenerates (e.g. map-chart's GeoJSON) -- wiping it on every run
// would silently delete data this script can't recreate.
async function swapStagedChartDirectory(
  stagingChartDir: string,
  targetDir: string,
  backupDir: string,
  keepExistingAssets: boolean,
): Promise<void> {
  const existingEntries = await readExistingEntries(targetDir)
  if (existingEntries === undefined) {
    await fs.mkdir(path.dirname(targetDir), { recursive: true })
    await fs.rename(stagingChartDir, targetDir)
    return
  }

  await fs.rename(targetDir, backupDir)
  try {
    await fs.rename(stagingChartDir, targetDir)
    if (keepExistingAssets && existingEntries.some(entry => entry.name === 'assets')) {
      await fs.rename(path.join(backupDir, 'assets'), path.join(targetDir, 'assets'))
    }
  } catch (error) {
    await fs.rm(targetDir, { recursive: true, force: true }).catch(() => undefined)
    await fs.rename(backupDir, targetDir).catch(() => undefined)
    throw error
  }

  await fs.rm(backupDir, { recursive: true, force: true })
}

async function writeAssets(
  assetsDir: string,
  assets: Readonly<Record<string, string>>,
): Promise<void> {
  await Promise.all(
    Object.entries(assets).map(async ([relativePath, content]) => {
      const filePath = path.join(assetsDir, relativePath)
      await fs.mkdir(path.dirname(filePath), { recursive: true })
      await fs.writeFile(filePath, content)
    }),
  )
}

export interface WriteResult {
  readonly chartType: string
  readonly noteCount: number
  readonly baseFileCount: number
}

export async function writeChartTypeDirectory(
  spec: ChartExampleSpec,
  seed: number,
  vaultRoot: string,
): Promise<WriteResult> {
  const notes = buildNotes(spec, seed)
  const variantsByFile = R.groupBy(spec.variants, variant => variant.fileName)
  const fileEntries = Object.entries(variantsByFile)

  await fs.mkdir(vaultRoot, { recursive: true })
  const stagingVaultRoot = await fs.mkdtemp(
    path.join(vaultRoot, `.vault-gen-staging-${spec.chartType.replaceAll('/', '-')}-`),
  )

  try {
    const writeErrors = await Promise.all(
      notes.map(note => writeNoteToVault(stagingVaultRoot, note)),
    )
    const failures = writeErrors.filter((err): err is Error => err instanceof Error)
    if (failures.length > 0) {
      throw new Error(
        `Failed to write ${failures.length} note(s) for ${spec.chartType}: ${failures.map(e => e.message).join('; ')}`,
      )
    }

    await Promise.all(
      fileEntries.map(async ([, variants]) => {
        if (!variants || variants.length === 0) {
          return
        }
        const firstVariant = variants[0]
        if (!firstVariant) {
          return
        }
        const filePath = baseFilePath(stagingVaultRoot, spec.chartType, firstVariant)
        await fs.mkdir(path.dirname(filePath), { recursive: true })
        await fs.writeFile(filePath, buildBaseFileYaml(spec.chartType, variants))
      }),
    )

    const stagingChartDir = path.join(stagingVaultRoot, spec.chartType)
    await fs.mkdir(stagingChartDir, { recursive: true })
    await writeAssets(path.join(stagingChartDir, 'assets'), spec.assets ?? {})

    const targetDir = path.join(vaultRoot, spec.chartType)
    const backupDir = `${stagingVaultRoot}-backup`
    await swapStagedChartDirectory(stagingChartDir, targetDir, backupDir, spec.assets === undefined)

    return {
      chartType: spec.chartType,
      noteCount: notes.length,
      baseFileCount: fileEntries.length,
    }
  } finally {
    await fs.rm(stagingVaultRoot, { recursive: true, force: true })
  }
}

export async function writeAllChartTypeDirectories(
  specs: readonly ChartExampleSpec[],
  seed: number,
  vaultRoot: string,
): Promise<readonly WriteResult[]> {
  return Promise.all(specs.map(spec => writeChartTypeDirectory(spec, seed, vaultRoot)))
}

function buildLoadTestMarkdown(spec: ChartExampleSpec, noteCount: number): string {
  const sections = spec.variants.flatMap(variant => [
    `## ${variant.viewName}`,
    '',
    `![[Load.base#${variant.viewName}]]`,
    '',
  ])

  return [
    `# ${spec.chartType} load test`,
    '',
    spec.description,
    '',
    `- Notes in \`${spec.chartType}/load/data/\`: ${noteCount}`,
    `- Views in \`Load.base\`: ${spec.variants.length}`,
    '',
    ...sections,
  ].join('\n')
}

async function swapStagedDirectory(
  stagingDir: string,
  targetDir: string,
  backupDir: string,
): Promise<void> {
  const existingEntries = await readExistingEntries(targetDir)
  if (existingEntries === undefined) {
    await fs.mkdir(path.dirname(targetDir), { recursive: true })
    await fs.rename(stagingDir, targetDir)
    return
  }

  await fs.rename(targetDir, backupDir)
  try {
    await fs.rename(stagingDir, targetDir)
  } catch (error) {
    await fs.rm(targetDir, { recursive: true, force: true }).catch(() => undefined)
    await fs.rename(backupDir, targetDir).catch(() => undefined)
    throw error
  }

  await fs.rm(backupDir, { recursive: true, force: true })
}

// Writes ONLY `<chart-type>/load/` containing `Load.base`, `Load.md`, and
// `data/*.md`, leaving sibling Basic files (`Basic.base`, `notes/`, `assets/`)
// and the vault-level `Directory.md` untouched.
export async function writeLoadTestDirectory(
  spec: ChartExampleSpec,
  seed: number,
  vaultRoot: string,
): Promise<WriteResult> {
  const rows = spec.sampleRows(seed)
  const dataRelDir = path.join(spec.chartType, 'load', 'data')
  const notes = rows.map((frontmatter, index) =>
    createNote(
      path.join(dataRelDir, `${spec.notePrefix}-${padIndex(index, rows.length)}.md`),
      frontmatter,
    ),
  )

  const loadFolder = `${spec.chartType}/load/data`
  const baseYaml = buildBaseFileYaml(spec.chartType, spec.variants, {
    folderFilter: `file.inFolder("${loadFolder}")`,
  })
  const loadMarkdown = buildLoadTestMarkdown(spec, notes.length)

  await fs.mkdir(vaultRoot, { recursive: true })
  const stagingVaultRoot = await fs.mkdtemp(
    path.join(vaultRoot, `.vault-gen-load-staging-${spec.chartType.replaceAll('/', '-')}-`),
  )

  try {
    const writeErrors = await Promise.all(
      notes.map(note => writeNoteToVault(stagingVaultRoot, note)),
    )
    const failures = writeErrors.filter((err): err is Error => err instanceof Error)
    if (failures.length > 0) {
      throw new Error(
        `Failed to write ${failures.length} load-test note(s) for ${spec.chartType}: ${failures.map(e => e.message).join('; ')}`,
      )
    }

    const stagingLoadDir = path.join(stagingVaultRoot, spec.chartType, 'load')
    await fs.mkdir(stagingLoadDir, { recursive: true })
    await Promise.all([
      fs.writeFile(path.join(stagingLoadDir, 'Load.base'), baseYaml),
      fs.writeFile(path.join(stagingLoadDir, 'Load.md'), loadMarkdown),
    ])

    const targetLoadDir = path.join(vaultRoot, spec.chartType, 'load')
    const backupDir = `${stagingVaultRoot}-backup`
    await swapStagedDirectory(stagingLoadDir, targetLoadDir, backupDir)

    return {
      chartType: spec.chartType,
      noteCount: notes.length,
      baseFileCount: 1,
    }
  } finally {
    await fs.rm(stagingVaultRoot, { recursive: true, force: true })
  }
}
