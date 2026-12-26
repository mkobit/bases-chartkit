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
  it('keeps load-test chart types separate from the default registry', () => {
    const defaultTypes = new Set(registry.map(spec => spec.chartType))
    const overlap = loadRegistry.filter(spec => defaultTypes.has(spec.chartType))
    expect(overlap).toEqual([])
  })

  it('produces expected large row counts for bar, line, scatter, and graph specs', () => {
    const countsByType = Object.fromEntries(
      loadRegistry.map(spec => [spec.chartType, spec.sampleRows(TEST_SEED).length]),
    )
    expect(countsByType).toEqual({
      'bar-load': LOAD_TEST_COUNTS.barRows,
      'line-load': LOAD_TEST_COUNTS.lineRows,
      'scatter-load': LOAD_TEST_COUNTS.scatterRows,
      'graph-load': LOAD_TEST_COUNTS.graphEdges,
    })
  })

  it('builds a connected graph with exact unique node and directed edge counts', () => {
    const graphSpec = loadRegistry.find(spec => spec.chartType === 'graph-load')
    expect(graphSpec).toBeDefined()
    const rows = graphSpec ? graphSpec.sampleRows(TEST_SEED) : []

    for (const row of rows) {
      expect(String(row.Source)).not.toBe(String(row.Target))
    }

    const nodes = new Set(rows.flatMap(row => [String(row.Source), String(row.Target)]))
    const edges = new Set(rows.map(row => `${String(row.Source)}->${String(row.Target)}`))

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

  it('keeps default --dry-run pointing at the standard example vault without load-test specs', async () => {
    const result = await runCli(['--dry-run'])
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('bases-chartkit-example-vault')
    expect(result.stdout).not.toContain('bar-load')
    expect(result.stdout).not.toContain('graph-load')
  })

  it('selects load-test vault directory and specs when --load --dry-run is passed', async () => {
    const result = await runCli(['--load', '--dry-run'])
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('bases-chartkit-load-test-vault')
    expect(result.stdout).toContain('bar-load')
    expect(result.stdout).toContain('line-load')
    expect(result.stdout).toContain('scatter-load')
    expect(result.stdout).toContain('graph-load')
  })

  it('writes deterministic note files, .base files, and Directory.md into --out-dir', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bases-chartkit-load-test-'))
    try {
      const runResult = await runCli(['--load', '--skip-confirm', '--out-dir', tempDir])
      expect(runResult.exitCode).toBe(0)

      const barNotes = await fs.readdir(path.join(tempDir, 'bar-load', 'notes'))
      const lineNotes = await fs.readdir(path.join(tempDir, 'line-load', 'notes'))
      const scatterNotes = await fs.readdir(path.join(tempDir, 'scatter-load', 'notes'))
      const graphNotes = await fs.readdir(path.join(tempDir, 'graph-load', 'notes'))
      const directoryMd = await fs.readFile(path.join(tempDir, 'Directory.md'), 'utf8')
      const graphBase = await fs.readFile(path.join(tempDir, 'graph-load', 'Basic.base'), 'utf8')

      expect(barNotes.length).toBe(LOAD_TEST_COUNTS.barRows)
      expect(lineNotes.length).toBe(LOAD_TEST_COUNTS.lineRows)
      expect(scatterNotes.length).toBe(LOAD_TEST_COUNTS.scatterRows)
      expect(graphNotes.length).toBe(LOAD_TEST_COUNTS.graphEdges)
      expect(directoryMd).toContain('graph-load/Basic.base')
      expect(graphBase).toContain('type: graph-chart')
      expect(graphBase).toContain('file.folder == "graph-load/notes"')
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true })
    }
  })
})
