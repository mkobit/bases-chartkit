// Writes the JSON Schema of the chart view options.
// Usage: bun run schema:generate
import * as path from 'node:path'
import { formatBaseSchema } from './base-schema'

const OUTPUT = path.resolve(import.meta.dirname, '../docs/base-chart-views.schema.json')

async function main(): Promise<void> {
  await Bun.write(OUTPUT, formatBaseSchema())
  process.stdout.write(`Wrote ${path.relative(process.cwd(), OUTPUT)}\n`)
}

void main()
