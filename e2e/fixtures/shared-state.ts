/**
 * All tests of a suite share one Obsidian instance, so a test must restore each
 * note, plugin setting, and appearance change that it makes.
 */

import type { App } from 'obsidian'

// This function runs in the Obsidian renderer, so it must not use outer names.
export async function describeSharedState(app: App): Promise<readonly string[]> {
  // Obsidian loads the vault files and the plugins before the layout is ready.
  await new Promise<void>(resolve => {
    app.workspace.onLayoutReady(() => resolve())
  })
  const plugin = app.plugins.plugins['bases-chartkit']
  const settings =
    typeof plugin === 'object' && plugin !== null && 'settings' in plugin ? plugin.settings : null
  // Obsidian writes a base file again, with different quotes, when it opens the file.
  const files = app.vault
    .getFiles()
    .map(file =>
      file.extension === 'base'
        ? `file ${file.path}`
        : `file ${file.path} (${file.stat.size} bytes)`,
    )
  const theme = document.body.classList.contains('theme-dark') ? 'dark' : 'light'
  return [`settings ${JSON.stringify(settings)}`, `appearance ${theme}`, ...files]
}

/** Lists the entries that a test removed (-) and added (+). */
export function diffSharedState(
  before: readonly string[],
  after: readonly string[],
): readonly string[] {
  const earlier = new Set(before)
  const later = new Set(after)
  return [
    ...before.filter(entry => !later.has(entry)).map(entry => `- ${entry}`),
    ...after.filter(entry => !earlier.has(entry)).map(entry => `+ ${entry}`),
  ]
}
