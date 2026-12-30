import * as R from 'remeda'
import type { ChartVariantSpec } from './spec'

// Every prop-key style this repo's .base files actually use: single
// `note.X` values (xAxisProp, yAxisProp, seriesProp, targetProp, ...) and
// comma-separated multi-prop lists (metricProps, xProp). Both need their
// `note.X` fragments pulled out to build the shared `properties:` block.
function extractPropertyIds(value: string): readonly string[] {
  return R.pipe(
    value.split(','),
    R.map(part => part.trim()),
    R.filter(part => part.startsWith('note.')),
  )
}

function extractFilterPropertyIds(filter: string): readonly string[] {
  const matches = filter.match(/note\.[A-Za-z0-9_]+/g)
  return matches ?? []
}

function collectPropertyIds(variant: ChartVariantSpec): readonly string[] {
  return [
    ...Object.values(variant.propBindings).flatMap(extractPropertyIds),
    ...(variant.filters ?? []).flatMap(extractFilterPropertyIds),
  ]
}

function collectAllPropertyIds(variants: readonly ChartVariantSpec[]): readonly string[] {
  return R.pipe(
    variants.flatMap(collectPropertyIds),
    R.unique(),
    R.sort((a, b) => a.localeCompare(b)),
  )
}

function displayNameFor(propertyId: string): string {
  const bareName = propertyId.replace(/^note\./, '')
  // Insert a space before each capital that follows a lowercase letter, so
  // e.g. 'LifeExpectancy' -> 'Life Expectancy' -- matches how existing
  // hand-written .base files title-case their displayName values.
  return bareName.replace(/([a-z])([A-Z])/g, '$1 $2')
}

function serializePropertiesBlock(propertyIds: readonly string[]): readonly string[] {
  if (propertyIds.length === 0) {
    return []
  }
  return [
    'properties:',
    ...propertyIds.flatMap(id => [`  ${id}:`, `    displayName: ${displayNameFor(id)}`]),
  ]
}

// A multi-line string (an `echartsOption`) becomes a YAML literal block, so it
// stays readable in the .base file and needs no quote escaping.
function serializeLiteralOption(key: string, value: string | number | boolean): readonly string[] {
  if (typeof value !== 'string') {
    return [`    ${key}: ${value}`]
  }
  return value.includes('\n')
    ? [`    ${key}: |-`, ...value.split('\n').map(line => `      ${line}`)]
    : [`    ${key}: ${JSON.stringify(value)}`]
}

// Merge every variant's `formulas` into one file-level block. A Bases file
// has a single top-level `formulas:` map shared by all its views, so
// same-named formulas across variants must resolve to one definition;
// last-writer-wins keeps that deterministic. Single-quote the expression so
// its inner double-quoted format tokens (e.g. .format("MMMM DD, YYYY")) stay
// valid YAML.
function serializeFormulasBlock(variants: readonly ChartVariantSpec[]): readonly string[] {
  const merged = variants.reduce<Record<string, string>>(
    (acc, variant) => ({ ...acc, ...(variant.formulas ?? {}) }),
    {},
  )
  const entries = Object.entries(merged)
  if (entries.length === 0) {
    return []
  }
  return ['formulas:', ...entries.map(([name, expression]) => `  ${name}: '${expression}'`)]
}

function serializeViewItem(
  chartType: string,
  variant: ChartVariantSpec,
  folderFilterOverride?: string,
): readonly string[] {
  const literalLines = Object.entries(variant.literalOptions ?? {}).flatMap(([key, value]) =>
    serializeLiteralOption(key, value),
  )
  const bindingLines = Object.entries(variant.propBindings).map(
    ([key, value]) => `    ${key}: ${value}`,
  )

  // Every variant scopes to its own chart-type directory's notes by
  // default -- without this, a view with no other filter matches every
  // note in the whole vault (confirmed empirically: an unscoped bar/
  // view showed "156 results" against the full vault instead of its own
  // 9 notes), which gets worse as more chart-type directories are added.
  const folderFilter = folderFilterOverride ?? `file.folder == "${chartType}/notes"`
  const allFilters = [folderFilter, ...(variant.filters ?? [])]
  const filterLines = ['    filters:', '      and:', ...allFilters.map(f => `        - ${f}`)]

  return [
    `  - type: ${variant.viewType}`,
    `    name: ${variant.viewName}`,
    ...bindingLines,
    ...literalLines,
    ...filterLines,
  ]
}

function serializeViewsBlock(
  chartType: string,
  variants: readonly ChartVariantSpec[],
  folderFilterOverride?: string,
): readonly string[] {
  return [
    'views:',
    ...variants.flatMap(variant => serializeViewItem(chartType, variant, folderFilterOverride)),
  ]
}

export interface BuildBaseFileOptions {
  readonly folderFilter?: string
}

export function buildBaseFileYaml(
  chartType: string,
  variants: readonly ChartVariantSpec[],
  options?: BuildBaseFileOptions,
): string {
  const propertyIds = collectAllPropertyIds(variants)
  const lines = [
    ...serializePropertiesBlock(propertyIds),
    ...serializeFormulasBlock(variants),
    ...serializeViewsBlock(chartType, variants, options?.folderFilter),
  ]
  return `${lines.join('\n')}\n`
}
