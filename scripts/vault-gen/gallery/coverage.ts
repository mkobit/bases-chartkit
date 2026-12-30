import * as R from 'remeda'
import { z } from 'zod'
import type { GalleryDecision } from './decisions'
import { gallerySourceUrl } from './recipe'
import type { GalleryRecipe } from './recipe'

// The part of the survey manifest (scripts/survey-echarts-gallery.ts) that
// coverage needs. Zod drops the other fields.
export const GalleryManifestSchema = z.object({
  capturedAt: z.string(),
  categories: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        examples: z.array(z.object({ id: z.string(), title: z.string() })).readonly(),
      }),
    )
    .readonly(),
})

export type GalleryManifest = z.infer<typeof GalleryManifestSchema>

export type CoverageStatus = 'generated' | GalleryDecision['status'] | 'unreviewed'

export interface CoverageEntry {
  readonly id: string
  readonly title: string
  readonly categories: readonly string[]
  readonly status: CoverageStatus
  readonly recipes: readonly string[]
  readonly reason?: string
  // Source at the pinned revision that the recipe was reviewed against.
  readonly reviewedSource?: string
}

export interface CoverageInput {
  readonly manifest: GalleryManifest
  readonly recipes: readonly GalleryRecipe[]
  readonly exampleDecisions: Readonly<Record<string, GalleryDecision>>
  readonly categoryDecisions: Readonly<Record<string, GalleryDecision>>
}

export interface CoverageReport {
  readonly entries: readonly CoverageEntry[]
  // Recipes and decisions that disagree with the manifest or each other.
  readonly problems: readonly string[]
}

export function buildCoverage(input: CoverageInput): CoverageReport {
  const { manifest, recipes, exampleDecisions, categoryDecisions } = input
  const categoryIds = manifest.categories.map(category => category.id)
  const examples = R.pipe(
    manifest.categories.flatMap(category =>
      category.examples.map(example => ({ ...example, category: category.id })),
    ),
    R.groupBy(example => example.id),
    R.values(),
    R.map(cards => ({
      id: cards[0].id,
      title: cards[0].title,
      categories: R.unique(cards.map(card => card.category)),
    })),
  )
  const examplesById = new Map(examples.map(example => [example.id, example]))

  const entries = examples.map((example): CoverageEntry => {
    const recipeIds = recipes
      .filter(recipe => recipe.sourceIds.includes(example.id))
      .map(recipe => recipe.id)
    if (recipeIds.length > 0) {
      return {
        ...example,
        status: 'generated',
        recipes: recipeIds,
        reviewedSource: gallerySourceUrl(example.id),
      }
    }
    const decision =
      exampleDecisions[example.id] ??
      example.categories.map(id => categoryDecisions[id]).find(found => found !== undefined)
    return decision
      ? { ...example, status: decision.status, recipes: [], reason: decision.reason }
      : { ...example, status: 'unreviewed', recipes: [] }
  })

  const recipeProblems = recipes.flatMap(recipe => {
    const sourceCategories = R.unique(
      recipe.sourceIds.flatMap(id => examplesById.get(id)?.categories ?? []),
    )
    return [
      ...recipe.sourceIds
        .filter(id => !examplesById.has(id))
        .map(id => `Recipe "${recipe.id}": source "${id}" is not in the manifest.`),
      ...recipe.categories
        .filter(id => !sourceCategories.includes(id))
        .map(id => `Recipe "${recipe.id}": no source example is in category "${id}".`),
    ]
  })
  const generatedIds = new Set(recipes.flatMap(recipe => recipe.sourceIds))
  const decisionProblems = Object.keys(exampleDecisions).flatMap(id => [
    ...(examplesById.has(id) ? [] : [`Decision for "${id}": the example is not in the manifest.`]),
    ...(generatedIds.has(id) ? [`Decision for "${id}": the example already has a recipe.`] : []),
  ])
  const categoryProblems = Object.keys(categoryDecisions)
    .filter(id => !categoryIds.includes(id))
    .map(id => `Decision for category "${id}": the category is not in the manifest.`)

  return { entries, problems: [...recipeProblems, ...decisionProblems, ...categoryProblems] }
}

const STATUSES: readonly CoverageStatus[] = [
  'generated',
  'requires-adapter',
  'deferred',
  'unreviewed',
]

function countByStatus(entries: readonly CoverageEntry[]): readonly number[] {
  return STATUSES.map(status => entries.filter(entry => entry.status === status).length)
}

const tableRow = (cells: readonly (string | number)[]): string =>
  `| ${cells.map(cell => String(cell).replaceAll('|', String.raw`\|`)).join(' | ')} |`

export function renderCoverageMarkdown(
  manifest: GalleryManifest,
  entries: readonly CoverageEntry[],
): string {
  const countHeader = [tableRow(['Category', ...STATUSES]), '| --- | ---: | ---: | ---: | ---: |']
  return [
    '# ECharts gallery coverage',
    '',
    `Inventory captured at ${manifest.capturedAt}. An example can be in more than one category, so the category rows add up to more than the total.`,
    '',
    ...countHeader,
    ...manifest.categories.map(category =>
      tableRow([
        category.name,
        ...countByStatus(entries.filter(entry => entry.categories.includes(category.id))),
      ]),
    ),
    tableRow(['**Unique examples**', ...countByStatus(entries)]),
    '',
    '## Examples',
    '',
    tableRow(['Example', 'Title', 'Status', 'Recipe or reason']),
    '| --- | --- | --- | --- |',
    ...R.sortBy(
      entries,
      entry => STATUSES.indexOf(entry.status),
      entry => entry.id,
    ).map(entry =>
      tableRow([
        entry.reviewedSource ? `[${entry.id}](${entry.reviewedSource})` : entry.id,
        entry.title,
        entry.status,
        entry.reason ?? entry.recipes.join(', '),
      ]),
    ),
    '',
  ].join('\n')
}
