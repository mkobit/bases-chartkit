import type { FrontmatterValue } from './schema'

export const serializeFrontmatter = (fm: Readonly<Record<string, FrontmatterValue>>): string => {
  const entries = Object.entries(fm)
  if (entries.length === 0) {
    return '---\n---\n'
  }

  const lines = entries.flatMap(([key, value]) => {
    if (typeof value === 'string') {
      // A JSON string is also a YAML string, with quotes, backslashes, and line breaks escaped.
      return [`${key}: ${JSON.stringify(value)}`]
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      return [`${key}: ${value}`]
    }
    if (Array.isArray(value)) {
      return [`${key}:`, ...value.map(item => `  - ${item}`)]
    }
    // Explicitly check for Temporal types using instanceof
    if (
      value instanceof Temporal.PlainDate ||
      value instanceof Temporal.Instant ||
      value instanceof Temporal.PlainDateTime ||
      value instanceof Temporal.ZonedDateTime
    ) {
      return [`${key}: ${String(value)}`]
    }
    return []
  })

  return ['---', ...lines, '---'].join('\n') + '\n'
}
