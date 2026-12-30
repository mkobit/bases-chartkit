import * as fs from 'node:fs/promises'
import * as path from 'node:path'

// The example vault has views with `theme: Vintage`. A theme works only when the
// plugin settings contain it. The plugin uses its defaults for the other settings.
const EXAMPLE_SETTINGS = {
  customThemes: [
    {
      name: 'Vintage',
      json: JSON.stringify({
        color: [
          '#d87c7c',
          '#919e8b',
          '#d7ab82',
          '#6e7074',
          '#61a0a8',
          '#efa18d',
          '#787464',
          '#cc7e63',
          '#724e58',
          '#4b565b',
        ],
        backgroundColor: 'rgba(254,248,239,1)',
      }),
    },
    {
      name: 'Cool',
      json: JSON.stringify({
        color: [
          '#07a2a4',
          '#9a7fd1',
          '#588dd5',
          '#f5994e',
          '#c05050',
          '#59678c',
          '#c9ab00',
          '#7eb00a',
        ],
      }),
    },
  ],
}

/** Writes the plugin settings for the example vault and returns the path of the file. */
export async function writeExampleSettings(vaultPath: string): Promise<string> {
  const settingsPath = path.join(vaultPath, '.obsidian', 'plugins', 'bases-chartkit', 'data.json')
  await fs.mkdir(path.dirname(settingsPath), { recursive: true })
  await fs.writeFile(settingsPath, JSON.stringify(EXAMPLE_SETTINGS, null, 2))
  return settingsPath
}
