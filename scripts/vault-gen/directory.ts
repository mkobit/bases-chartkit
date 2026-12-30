import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import * as R from 'remeda'
import { GALLERY_DIR } from './gallery/recipe'
import { variantRelativePath } from './spec'
import type { ChartExampleSpec } from './spec'

// Static rather than derived from the registry -- filtering on the built-in
// file.ext property lists every .base file in the vault (including future
// chart types) with no per-chart-type data to keep in sync. Confirmed
// working in bck-685.5's Phase 0 spike. Embedded as an inline ```base fence
// in Directory.md (rather than a standalone Directory.base + ![[embed]])
// so the index has no second file to keep track of. file.folder is exposed
// alongside file.name since every example's file name is just "Basic.base"
// -- file.folder is what actually distinguishes rows in cards/list view.
const DIRECTORY_BASE_YAML = `filters:
  and:
    - file.ext == "base"
properties:
  file.folder:
    displayName: Chart type
views:
  - type: cards
    name: Chart types (cards)
    order:
      - file.name
      - file.folder
  - type: list
    name: Chart types (list)
    order:
      - file.name
      - file.folder
`

function primaryVariantPath(spec: ChartExampleSpec): string {
  const [firstVariant] = spec.variants
  if (!firstVariant) {
    throw new Error(`Chart type "${spec.chartType}" has no variants`)
  }
  return variantRelativePath(spec.chartType, firstVariant)
}

// bck-i9b.6: appends a link to the canonical Apache ECharts gallery example
// this chart type is modeled after, when the spec has a verified one (see
// spec.ts's `echartsExample` and the call sites in registry.ts). Omitted
// entirely for chart types with no confirmed 1:1 gallery example.
function echartsSuffix(spec: ChartExampleSpec): string {
  return spec.echartsExampleUrl ? ` ([ECharts example](${spec.echartsExampleUrl}))` : ''
}

function isGallerySpec(spec: ChartExampleSpec): boolean {
  return spec.chartType.startsWith(`${GALLERY_DIR}/`)
}

function specLinks(
  specs: readonly ChartExampleSpec[],
  label: (spec: ChartExampleSpec) => string,
): readonly string[] {
  return R.pipe(
    specs,
    R.sortBy(spec => spec.chartType),
    R.map(
      spec =>
        `- **[[${primaryVariantPath(spec)}|${label(spec)}]]** — ${spec.description}${echartsSuffix(spec)}`,
    ),
  )
}

function section(heading: string, lines: readonly string[]): readonly string[] {
  return lines.length === 0 ? [] : [`## ${heading}`, '', ...lines, '']
}

function buildDirectoryMarkdown(specs: readonly ChartExampleSpec[]): string {
  const [gallerySpecs, chartTypeSpecs] = R.partition(specs, isGallerySpec)

  return [
    '# Bases Chart Kit example vault',
    '',
    "This vault demonstrates every chart type supported by Bases Chart Kit. Each folder is a self-contained example: the chart type's `.base` file(s) plus the backing notes they read from.",
    '',
    'Browse every example `.base` file interactively:',
    '',
    '```base',
    DIRECTORY_BASE_YAML.trimEnd(),
    '```',
    '',
    ...section(
      'Chart types',
      specLinks(chartTypeSpecs, spec => spec.chartType),
    ),
    ...section(
      'Gallery examples',
      specLinks(gallerySpecs, spec => spec.variants[0]?.viewName ?? spec.chartType),
    ),
  ].join('\n')
}

async function isGenerated(spec: ChartExampleSpec, vaultRoot: string): Promise<boolean> {
  return Bun.file(path.join(vaultRoot, primaryVariantPath(spec))).exists()
}

// Pass the full registry, not the subset that a filter selected. The index
// lists each spec whose .base file is in the vault, so a partial run keeps the
// other examples and a partial temporary vault has no dead links.
export async function writeDirectoryIndex(
  specs: readonly ChartExampleSpec[],
  vaultRoot: string,
): Promise<void> {
  const generated = await Promise.all(specs.map(spec => isGenerated(spec, vaultRoot)))
  const present = specs.filter((_, index) => generated[index])
  await fs.writeFile(path.join(vaultRoot, 'Directory.md'), buildDirectoryMarkdown(present))
}
