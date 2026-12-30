import { describe, expect, it } from 'bun:test'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import { LOAD_TEST_COUNTS, loadRegistry } from '../scripts/vault-gen/load-registry'
import { registry } from '../scripts/vault-gen/registry'

const SCRIPT_PATH = path.resolve(import.meta.dirname, '..', 'scripts', 'generate-example-vault.ts')
const TEST_SEED = 20_260_722

async function runCli(
  args: readonly string[],
): Promise<{ readonly exitCode: number; readonly stdout: string; readonly stderr: string }> {
  const proc = Bun.spawn(['bun', SCRIPT_PATH, ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ])
  return { exitCode, stdout, stderr }
}

describe('load-test vault generator', () => {
  it('targets existing chart types from the standard registry with a single Load.base and multiple views', () => {
    const defaultTypes = new Set(registry.map(spec => spec.chartType))
    for (const spec of loadRegistry) {
      expect(defaultTypes.has(spec.chartType)).toBe(true)
      expect(spec.variants.length).toBeGreaterThanOrEqual(2)
      expect(new Set(spec.variants.map(v => v.fileName))).toEqual(new Set(['Load.base']))
    }
  })

  it('produces expected large row counts for bar, line, scatter, and graph specs', () => {
    const countsByType = Object.fromEntries(
      loadRegistry.map(spec => [spec.chartType, spec.sampleRows(TEST_SEED).length]),
    )
    expect(countsByType).toEqual({
      bar: LOAD_TEST_COUNTS.barRows,
      line: LOAD_TEST_COUNTS.lineRows,
      scatter: LOAD_TEST_COUNTS.scatterRows,
      graph: LOAD_TEST_COUNTS.graphEdges,
    })
  })

  it('builds a connected graph with exact unique node and directed edge counts', () => {
    const graphSpec = loadRegistry.find(spec => spec.chartType === 'graph')
    expect(graphSpec).toBeDefined()
    const rows = graphSpec ? graphSpec.sampleRows(TEST_SEED) : []

    for (const row of rows) {
      expect(String(row['Source'])).not.toBe(String(row['Target']))
    }

    const nodes = new Set(rows.flatMap(row => [String(row['Source']), String(row['Target'])]))
    const edges = new Set(rows.map(row => `${String(row['Source'])}->${String(row['Target'])}`))

    expect(nodes.size).toBe(LOAD_TEST_COUNTS.graphNodes)
    expect(edges.size).toBe(LOAD_TEST_COUNTS.graphEdges)
  })

  it('generates byte-identical data for the same seed and changes output for a different seed', () => {
    for (const spec of loadRegistry) {
      const firstRun = spec.sampleRows(TEST_SEED)
      const secondRun = spec.sampleRows(TEST_SEED)
      const otherSeedRun = spec.sampleRows(TEST_SEED + 1)

      expect(secondRun).toEqual(firstRun)
      expect(otherSeedRun).not.toEqual(firstRun)
    }
  })

  it('keeps default --dry-run pointing at the standard example vault without load layout', async () => {
    const result = await runCli(['--dry-run'])
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('bases-chartkit-example-vault')
    expect(result.stdout).not.toContain('<chart-type>/load/')
  })

  it('targets the shared example vault with <chart-type>/load/ layout when --load --dry-run is passed', async () => {
    const result = await runCli(['--load', '--dry-run'])
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('bases-chartkit-example-vault')
    expect(result.stdout).toContain('<chart-type>/load/{Load.base, Load.md, data/*.md}')
    expect(result.stdout).toContain('Chart types (4): bar, line, scatter, graph')
  })

  it('writes <chart-type>/load/{Load.base, Load.md, data/} and preserves existing Basic files and Directory.md', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bases-chartkit-load-test-'))
    try {
      const sentinelDirectory = '# Existing Directory\n'
      const sentinelBasicBase = 'views:\n  - type: bar-chart\n    name: Existing basic\n'
      const sentinelNote = '---\nDepartment: Sentinel\n---\n'

      await fs.writeFile(path.join(tempDir, 'Directory.md'), sentinelDirectory)
      await fs.mkdir(path.join(tempDir, 'bar', 'notes'), { recursive: true })
      await fs.writeFile(path.join(tempDir, 'bar', 'Basic.base'), sentinelBasicBase)
      await fs.writeFile(path.join(tempDir, 'bar', 'notes', 'Keep.md'), sentinelNote)

      const runResult = await runCli(['--load', '--skip-confirm', '--out-dir', tempDir])
      expect(runResult.exitCode).toBe(0)

      // Existing Basic files and Directory.md must remain untouched.
      expect(await fs.readFile(path.join(tempDir, 'Directory.md'), 'utf8')).toBe(sentinelDirectory)
      expect(await fs.readFile(path.join(tempDir, 'bar', 'Basic.base'), 'utf8')).toBe(
        sentinelBasicBase,
      )
      expect(await fs.readFile(path.join(tempDir, 'bar', 'notes', 'Keep.md'), 'utf8')).toBe(
        sentinelNote,
      )

      const expectedCounts: Readonly<Record<string, number>> = {
        bar: LOAD_TEST_COUNTS.barRows,
        line: LOAD_TEST_COUNTS.lineRows,
        scatter: LOAD_TEST_COUNTS.scatterRows,
        graph: LOAD_TEST_COUNTS.graphEdges,
      }

      for (const spec of loadRegistry) {
        const loadDir = path.join(tempDir, spec.chartType, 'load')
        const entries = await fs.readdir(loadDir)
        expect(entries.toSorted()).toEqual(['Load.base', 'Load.md', 'data'])

        const dataFiles = await fs.readdir(path.join(loadDir, 'data'))
        expect(dataFiles.length).toBe(expectedCounts[spec.chartType] ?? -1)

        const loadBase = await fs.readFile(path.join(loadDir, 'Load.base'), 'utf8')
        expect(loadBase).toContain(`file.inFolder("${spec.chartType}/load/data")`)
        expect(loadBase).not.toContain(`file.folder == "${spec.chartType}/notes"`)

        const loadMd = await fs.readFile(path.join(loadDir, 'Load.md'), 'utf8')
        for (const variant of spec.variants) {
          expect(loadBase).toContain(`name: ${variant.viewName}`)
          expect(loadMd).toContain(`![[Load.base#${variant.viewName}]]`)
        }
      }
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true })
    }
  })
})
