import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import { copyPluginArtifacts, parseVaultPath } from '../scripts/vault-reload'

const FILES = ['main.js', 'manifest.json', 'styles.css'] as const

describe('vault reload', () => {
  let tempDir = ''
  let rootDir = ''
  let vaultDir = ''
  let pluginDir = ''

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vault-reload-'))
    rootDir = path.join(tempDir, 'repo')
    vaultDir = path.join(tempDir, 'vault')
    pluginDir = path.join(vaultDir, '.obsidian', 'plugins', 'bases-chartkit')
    await fs.mkdir(rootDir, { recursive: true })
    await Promise.all(FILES.map(file => fs.writeFile(path.join(rootDir, file), `new ${file}`)))
  })

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true })
  })

  it('reads the vault path from the CLI output', () => {
    expect(parseVaultPath('=> /tmp/obs-vault\n')).toBe('/tmp/obs-vault')
    expect(() => parseVaultPath('=> undefined')).toThrow('did not return a vault path')
  })

  it('replaces the plugin files of the open vault', async () => {
    await fs.mkdir(pluginDir, { recursive: true })
    await fs.writeFile(path.join(pluginDir, 'main.js'), 'old main.js')

    await copyPluginArtifacts(rootDir, vaultDir)

    for (const file of FILES) {
      expect(await fs.readFile(path.join(pluginDir, file), 'utf8')).toBe(`new ${file}`)
    }
  })

  it('accepts a vault that links to the built files', async () => {
    await fs.mkdir(pluginDir, { recursive: true })
    await fs.symlink(path.join(rootDir, 'styles.css'), path.join(pluginDir, 'styles.css'))

    await copyPluginArtifacts(rootDir, vaultDir)

    expect(await fs.readFile(path.join(rootDir, 'styles.css'), 'utf8')).toBe('new styles.css')
  })

  it('does not add the plugin to a vault without it', async () => {
    await fs.mkdir(vaultDir, { recursive: true })
    let message = ''
    await copyPluginArtifacts(rootDir, vaultDir).catch((err: unknown) => {
      message = String(err)
    })
    expect(message).toContain('does not have the plugin')
    expect(await fs.readdir(vaultDir)).toEqual([])
  })
})
