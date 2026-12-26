import type { SunburstSeriesOption, TreeSeriesOption, TreemapSeriesOption } from 'echarts'

// Centralized ECharts type bridges for recurring library-typing gaps where
// runtime ECharts behavior accepts shapes that the bundled TypeScript
// definitions reject. Isolating each bridge here keeps the eslint exemptions
// in one auditable module instead of duplicating them across transformers.

/**
 * Bridge a readonly array of typed chart row objects into ECharts'
 * `dataset.source` option without requiring an index signature on every row
 * interface.
 */
export function asDatasetSource(
  rows: readonly object[],
): ReadonlyArray<Readonly<Record<string, unknown>>> {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- normalizedData's row shape varies per chart; ECharts dataset.source accepts plain object rows without needing a wide index signature.
  return rows as ReadonlyArray<Readonly<Record<string, unknown>>>
}

/**
 * Bridge a string dataset dimension name to ECharts' `dimension` option.
 * ECharts types declare `dimension` as a numeric index, but string property
 * names work at runtime for object datasets.
 */
export function asDimensionName(dimName: string): number {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions, no-restricted-syntax -- ECharts types claim dimension must be number (index), but string (name) works for object datasets. Isolate this lie.
  return dimName as unknown as number
}

function asHierarchySeriesData<TNode>(data: readonly object[]): readonly TNode[] {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions, no-restricted-syntax -- our HierarchyNode tree shape structurally matches ECharts' sunburst, tree, and treemap data nodes; bridge past the wide OptionDataValue union.
  return data as unknown as readonly TNode[]
}

export const asSunburstData: (
  data: readonly object[],
) => readonly NonNullable<SunburstSeriesOption['data']>[number][] = asHierarchySeriesData

export const asTreeData: (
  data: readonly object[],
) => readonly NonNullable<TreeSeriesOption['data']>[number][] = asHierarchySeriesData

export const asTreemapData: (
  data: readonly object[],
) => readonly NonNullable<TreemapSeriesOption['data']>[number][] = asHierarchySeriesData
