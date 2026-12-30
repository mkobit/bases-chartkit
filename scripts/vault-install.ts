#!/usr/bin/env bun
import ObsidianLauncher from 'obsidian-launcher'
import * as path from 'node:path'
import { writeExampleSettings } from './example-settings'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const VAULT_PATH = path.join(ROOT_DIR, 'bases-chartkit-example-vault')
const CACHE_DIR = path.join(ROOT_DIR, '.obsidian-cache')

async function main(): Promise<void> {
  const launcher = new ObsidianLauncher({ cacheDir: CACHE_DIR })
  await launcher.installPlugins(VAULT_PATH, [{ path: ROOT_DIR }])
  const settingsPath = await writeExampleSettings(VAULT_PATH)
  console.log(`Installed the plugin and wrote the example themes to ${settingsPath}`)
}

main().catch((err: unknown) => {
  console.error('Fatal error in vault-install:', err instanceof Error ? err.message : String(err))
  process.exit(1)
})
