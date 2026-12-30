import type { Value } from 'obsidian'

// Obsidian's BasesNote#get() returns a `Value` wrapper (e.g.
// `{ icon: 'lucide-calendar', date: Date, time: false }` or
// `{ icon: 'lucide-binary', data: 3503 }`), not the raw property value.
// It duck-types as a record with a `renderTo` method (used internally by
// Obsidian to paint the value into the DOM) whose `toString()` produces the
// correctly formatted display text — unlike JSON.stringify, which dumps the
// wrapper's internal shape verbatim.
function isRenderableValue(o: unknown): o is Value {
  return isRecord(o) && typeof o['renderTo'] === 'function'
}

export function safeToString(val: unknown): string {
  if (val === null || val === undefined) {
    return ''
  }
  if (typeof val === 'string') {
    return val
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val)
  }
  if (isRenderableValue(val)) {
    const rendered = val.toString()
    // A note that matches the base's filter but was never given this
    // property surfaces as Obsidian's `NullValue` sentinel -- a Value wrapper
    // like any other, but its `toString()` renders the literal text "null"
    // rather than an empty string. Treat that placeholder as absent so it
    // doesn't leak into chart labels/categories as a bogus "null" entry.
    return rendered === 'null' ? '' : rendered
  }
  return JSON.stringify(val)
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// Obsidian's BasesView passes data items whose `note` (and similar) fields
// are class instances (e.g. `BasesNote`) — properties are accessed via
// `.get(key)`, NOT direct property access. We duck-type that: when direct
// access fails, fall back to a `.get(key)` accessor if one exists.
function isRecordWithGetAccessor(
  o: Record<string, unknown>,
): o is Record<string, unknown> & { readonly get: (key: string) => unknown } {
  return typeof o['get'] === 'function'
}

// A Bases data row (BasesEntry) resolves any property id -- note.*, file.*,
// and crucially formula.* -- through a single getValue(propertyId) evaluator.
function isRecordWithGetValueAccessor(
  o: Record<string, unknown>,
): o is Record<string, unknown> & { readonly getValue: (id: string) => unknown } {
  return typeof o['getValue'] === 'function'
}

function resolveSingleKey(o: Readonly<Record<string, unknown>>, key: string): unknown {
  const direct = key in o ? o[key] : undefined
  return direct !== undefined ? direct : isRecordWithGetAccessor(o) ? o.get(key) : undefined
}

function findDotIndices(path: string, startIndex = 0): readonly number[] {
  const dotIndex = path.indexOf('.', startIndex)
  return dotIndex === -1 ? [] : [dotIndex, ...findDotIndices(path, dotIndex + 1)]
}

function resolvePath(current: unknown, remainingPath: string): unknown {
  if (!isRecord(current)) {
    return undefined
  }
  const literal = resolveSingleKey(current, remainingPath)
  if (literal !== undefined) {
    return literal
  }
  const dotIndices = findDotIndices(remainingPath)
  return dotIndices.reduce<unknown>((found, dotIndex) => {
    if (found !== undefined) {
      return found
    }
    const prefix = remainingPath.slice(0, dotIndex)
    const rest = remainingPath.slice(dotIndex + 1)
    const next = resolveSingleKey(current, prefix)
    return next !== undefined ? resolvePath(next, rest) : undefined
  }, undefined)
}

export function getNestedValue(obj: unknown, path: string): unknown {
  if (!isRecord(obj)) {
    return undefined
  }
  // Bases formula results (`formula.<name>`) and file properties (`file.<prop>`)
  // are resolved via the entry's own getValue(propertyId) evaluator.
  // Formula results are computed lazily, and file properties (such as file.size,
  // file.ctime, file.mtime, file.folder) live in TFile stats/parents rather
  // than top-level file.* fields.
  if (
    (path.startsWith('formula.') || path.startsWith('file.')) &&
    isRecordWithGetValueAccessor(obj)
  ) {
    return obj.getValue(path)
  }
  const resolved = resolvePath(obj, path)
  if (resolved !== undefined) {
    return resolved
  }
  // BasesEntry exposes note.* properties (including dotted frontmatter keys
  // such as note.foo.bar) through getValue(propertyId) when no direct/note
  // field matched.
  if (path.startsWith('note.') && isRecordWithGetValueAccessor(obj)) {
    return obj.getValue(path)
  }
  return undefined
}

export function extractFilePath(item: unknown): string | undefined {
  if (!isRecord(item)) {
    return undefined
  }
  if (typeof item['_file'] === 'string' && item['_file'].length > 0) {
    return item['_file']
  }
  if (typeof item['filePath'] === 'string' && item['filePath'].length > 0) {
    return item['filePath']
  }
  if (
    isRecord(item['file']) &&
    typeof item['file']['path'] === 'string' &&
    item['file']['path'].length > 0
  ) {
    return item['file']['path']
  }
  if (typeof item['file.path'] === 'string' && item['file.path'].length > 0) {
    return item['file.path']
  }
  if (typeof item['file'] === 'string' && item['file'].length > 0) {
    return item['file']
  }
  if (isRecordWithGetValueAccessor(item)) {
    const val = item.getValue('file.path')
    if (typeof val === 'string' && val.length > 0) {
      return val
    }
    const rendered = safeToString(val)
    if (rendered.length > 0 && rendered !== 'null') {
      return rendered
    }
  }
  const nested = getNestedValue(item, 'file.path')
  return typeof nested === 'string' && nested.length > 0 ? nested : undefined
}

export interface RowMetadata {
  readonly rowIndex: number
  readonly filePath?: string
}

export function extractRowMetadata(item: unknown, index: number): RowMetadata {
  const rowIndex = isRecord(item) && typeof item['rowIndex'] === 'number' ? item['rowIndex'] : index
  const filePath = extractFilePath(item)
  return filePath !== undefined ? { rowIndex, filePath } : { rowIndex }
}

function isPresentValue(val: unknown): boolean {
  if (val === null || val === undefined) {
    return false
  }
  if (typeof val === 'string') {
    return val.trim().length > 0
  }
  if (isRecord(val) && isRenderableValue(val)) {
    return safeToString(val).trim().length > 0
  }
  return true
}

export function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null
  }
  if (typeof val === 'string') {
    if (val.trim().length === 0) {
      return null
    }
    const num = Number(val)
    return Number.isFinite(num) ? num : null
  }
  if (isRecord(val) && isRenderableValue(val)) {
    const str = safeToString(val).trim()
    if (str.length === 0) {
      return null
    }
    const num = Number(str)
    return Number.isFinite(num) ? num : null
  }
  return null
}

export function isNumericAxisValues(values: readonly unknown[]): boolean {
  const present: readonly unknown[] = values.filter(isPresentValue)
  return present.length > 0 && present.every(v => toFiniteNumber(v) !== null)
}

export interface MinMax {
  readonly min: number
  readonly max: number
}

/**
 * Computes the minimum and maximum of a numeric sequence in a single pass
 * without spreading the array onto the call stack.
 */
export function minMax(values: readonly number[]): MinMax | undefined {
  return values.reduce<MinMax | undefined>(
    (acc, val): MinMax =>
      acc === undefined
        ? { min: val, max: val }
        : { min: Math.min(acc.min, val), max: Math.max(acc.max, val) },
    undefined,
  )
}
