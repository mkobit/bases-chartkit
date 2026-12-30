import type * as fc from 'fast-check'
import { defineChartExampleSpec, echartsExample } from '../spec'
import type { ChartExampleSpec, ChartVariantSpec, FrontmatterRow } from '../spec'

// Every recipe writes to its own `gallery/<recipe-id>/` directory, so recipes
// with different note schemas never share notes and one recipe can be
// regenerated without touching another.
export const GALLERY_DIR = 'gallery'

export interface GalleryRecipe {
  readonly id: string
  // Gallery example IDs (the `c=` slug), most relevant first.
  // Reviewed as public/examples/ts/<id>.ts in apache/echarts-examples at commit
  // d28faadbb524af6bc9c267f1ef34479e35fd273f.
  readonly sourceIds: readonly [string, ...string[]]
  // Gallery category IDs from the survey manifest, for example `line`.
  readonly categories: readonly string[]
  readonly spec: ChartExampleSpec
}

export type GalleryRecipeConfig<T> = Readonly<{
  id: string
  sourceIds: readonly [string, ...string[]]
  categories: readonly string[]
  description: string
  notePrefix: string
  view: Omit<ChartVariantSpec, 'fileName'>
  assets?: ChartExampleSpec['assets']
  arbitrary: fc.Arbitrary<T>
}> &
  Readonly<{
    toRows: (sample: T) => readonly FrontmatterRow[]
  }>

export function defineGalleryRecipe<T>(config: GalleryRecipeConfig<T>): GalleryRecipe {
  return {
    id: config.id,
    sourceIds: config.sourceIds,
    categories: config.categories,
    spec: defineChartExampleSpec<T>({
      chartType: `${GALLERY_DIR}/${config.id}`,
      echartsExampleUrl: echartsExample(config.sourceIds[0]),
      description: config.description,
      notePrefix: config.notePrefix,
      variants: [{ ...config.view, fileName: `${config.id}.base` }],
      ...(config.assets !== undefined ? { assets: config.assets } : {}),
      arbitrary: config.arbitrary,
      toRows: config.toRows,
    }),
  }
}
