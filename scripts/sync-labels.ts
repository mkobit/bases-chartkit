import path from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'

const LabelSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^[0-9a-fA-F]{6}$/, 'Color must be a 6-character hex code without #'),
  description: z.string().min(1),
})

const LabelsFileSchema = z.object({
  labels: z.array(LabelSchema).min(1),
})

type LabelDefinition = z.infer<typeof LabelSchema>

const DEFAULT_LABELS_PATH = path.resolve(import.meta.dir, '../.github/labels.yml')

function loadLabels(filePath: string): Promise<readonly LabelDefinition[]> {
  return Bun.file(filePath)
    .text()
    .then(raw => {
      const parsed: unknown = Bun.YAML.parse(raw)
      return LabelsFileSchema.parse(parsed).labels
    })
}

function syncLabel(label: LabelDefinition, dryRun: boolean): void {
  const args = [
    'label',
    'create',
    label.name,
    '--color',
    label.color,
    '--description',
    label.description,
    '--force',
  ]
  if (dryRun) {
    console.log(`[dry-run] gh ${args.map(arg => JSON.stringify(arg)).join(' ')}`)
    return
  }

  const result = Bun.spawnSync(['gh', ...args], {
    stdout: 'inherit',
    stderr: 'inherit',
  })
  if (result.exitCode !== 0) {
    throw new Error(`Failed to sync label "${label.name}" (exit code ${result.exitCode}).`)
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean', default: false },
      'file': { type: 'string', default: DEFAULT_LABELS_PATH },
    },
    strict: true,
  })

  const labels = await loadLabels(path.resolve(values.file))
  for (const label of labels) {
    syncLabel(label, values['dry-run'])
  }

  const action = values['dry-run'] ? 'Previewed' : 'Synced'
  console.log(`${action} ${labels.length} labels from ${values.file}.`)
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Error: ${message}`)
    process.exit(1)
  })
}
