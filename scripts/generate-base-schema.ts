// Writes the JSON Schema of the chart view options.
// Usage: bun run schema:generate
import { plugin } from 'bun'
import * as path from 'node:path'
import { formatBaseSchema } from './base-schema'

const OUTPUT = path.resolve(import.meta.dirname, '../docs/base-chart-views.schema.json')

// The option lists do not need Obsidian, but the view classes extend its classes
// and import these names.
const OBSIDIAN_NAMES = [
  'BasesView',
  'ExtraButtonComponent',
  'Keymap',
  'Menu',
  'Modal',
  'Notice',
  'Platform',
  'Plugin',
  'PluginSettingTab',
  'Setting',
  'View',
  'parseYaml',
]

function stubObsidian(): void {
  void plugin({
    name: 'obsidian-stub',
    setup(build) {
      build.module('obsidian', () => ({
        loader: 'object',
        exports: Object.fromEntries(OBSIDIAN_NAMES.map(name => [name, function Stub() {}])),
      }))
    },
  })
}

async function main(): Promise<void> {
  stubObsidian()
  const { initializeI18n } = await import('../src/lang/i18n')
  await initializeI18n()
  const { CHART_VIEW_REGISTRATIONS } = await import('../src/views/register-views')

  const views = CHART_VIEW_REGISTRATIONS.map(({ type, getName, options }) => ({
    type,
    name: getName(),
    options: options(),
  }))
  await Bun.write(OUTPUT, formatBaseSchema(views))
  process.stdout.write(`Wrote ${path.relative(process.cwd(), OUTPUT)}\n`)
}

void main()
