#!/usr/bin/env bun
// Refresh the plugin in the running `vault:dev` Obsidian without restarting.
// Asks Obsidian for the path of the open vault, because `vault:dev` opens a
// temporary copy of the example vault. Copies the freshly-built
// main.js/manifest.json/styles.css into that vault, then reloads the plugin via
// Obsidian's official CLI (https://obsidian.md/help/cli).
//
// Iteration loop: `bun run dev` (esbuild watch) → edit → `bun run vault:reload`

import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { runObsidianCli } from './obsidian-cli'

const PLUGIN_ID = 'bases-chartkit'
const PLUGIN_ARTIFACTS = ['main.js', 'manifest.json', 'styles.css'] as const
const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const NOT_RUNNING_HINT = 'is `bun run vault:dev` running?'

/** Reads the vault path from the output of the CLI `eval` command, for example `=> /tmp/vault`. */
export function parseVaultPath(evalOutput: string): string {
  const vaultPath = evalOutput.trim().replace(/^=>\s*/, '')
  if (!path.isAbsolute(vaultPath)) {
    throw new Error(`Obsidian did not return a vault path, got: ${evalOutput}`)
  }
  return vaultPath
}

/** Copies the built plugin into a vault that already has it. */
export async function copyPluginArtifacts(rootDir: string, vaultPath: string): Promise<void> {
  const pluginDir = path.join(vaultPath, '.obsidian', 'plugins', PLUGIN_ID)
  await fs.access(pluginDir).catch(() => {
    throw new Error(`The open vault does not have the plugin: ${pluginDir}`)
  })
  await Promise.all(
    PLUGIN_ARTIFACTS.map(async file => {
      const source = await fs.realpath(path.join(rootDir, file)).catch(() => {
        throw new Error(`Missing ${file} at repo root. Run \`bun run build\` first.`)
      })
      const target = path.join(pluginDir, file)
      const currentTarget = await fs.realpath(target).catch(() => target)
      // A vault can link to the built files. Then there is nothing to copy.
      if (currentTarget !== source) {
        await fs.copyFile(source, target)
      }
    }),
  )
}

async function runCliOrThrow(args: readonly string[]): Promise<string> {
  const { stdout, stderr, exitCode } = await runObsidianCli(args)
  if (exitCode !== 0) {
    throw new Error(stderr || `obsidian-cli ${args[0] ?? ''} failed. ${NOT_RUNNING_HINT}`)
  }
  return stdout
}

async function main(): Promise<void> {
  const vaultPath = parseVaultPath(
    await runCliOrThrow(['eval', 'code=app.vault.adapter.getBasePath()']),
  )
  await copyPluginArtifacts(ROOT_DIR, vaultPath)
  const output = await runCliOrThrow(['plugin:reload', `id=${PLUGIN_ID}`])
  console.log(output || `Reloaded ${PLUGIN_ID} in ${vaultPath}`)
}

if (import.meta.main) {
  main().catch((err: unknown) => {
    console.error('Fatal error in vault-reload:', err instanceof Error ? err.message : String(err))
    process.exit(1)
  })
}
