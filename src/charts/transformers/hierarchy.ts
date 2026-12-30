import type { EChartsOption, SunburstSeriesOption, TreeSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { extractRowMetadata, getNestedValue, safeToString } from './bases-values'
import { asSunburstData, asTreeData } from './echarts-casts'
import { resolveCircularLayout } from './circular-layout'
import { getItemNotes, type ItemNotes } from './item-notes'
import { DEFAULT_CHART_WIDTH_PX, estimateTextWidth } from './legend'
import * as R from 'remeda'

export interface SunburstTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
}

export type TreeTransformerOptions = BaseTransformerOptions

export interface HierarchyNode extends ItemNotes {
  readonly name: string
  readonly value?: number
  readonly children?: readonly HierarchyNode[]
  readonly rowIndex?: number
  readonly filePath?: string
}

interface PathItem {
  readonly parts: readonly string[]
  readonly value: number | undefined
  readonly rowIndex: number
  readonly filePath?: string
}

/**
 * Helper to build a tree structure from slash-separated paths.
 */
export function buildHierarchy(
  data: BasesData,
  pathProp: string,
  valueProp?: string,
): readonly HierarchyNode[] {
  const paths: readonly PathItem[] = R.pipe(
    data,
    R.map((item, index): PathItem | null => {
      const meta = extractRowMetadata(item, index)
      const pathRaw = getNestedValue(item, pathProp)
      // `pathRaw` is typically a Bases `Value` wrapper (from `.get()`), not a
      // raw string -- unwrap it via `safeToString` the same way every other
      // transformer does before treating it as text to split on '/'.
      const pathStr = pathRaw === undefined || pathRaw === null ? '' : safeToString(pathRaw)
      return !pathStr
        ? null
        : ((): PathItem | null => {
            const parts: readonly string[] = pathStr.split('/').filter(p => p.length > 0)
            return parts.length === 0
              ? null
              : ((): PathItem => {
                  const valNum = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
                  const value = Number.isNaN(valNum) ? undefined : valNum

                  return {
                    parts,
                    value,
                    rowIndex: meta.rowIndex,
                    ...(meta.filePath !== undefined ? { filePath: meta.filePath } : {}),
                  }
                })()
          })()
    }),
    R.filter((x): x is PathItem => x !== null),
  )

  const buildLevel = (items: readonly PathItem[]): readonly HierarchyNode[] => {
    // Group by current level name. Iterate over keys + index lookup rather than
    // R.entries()' [key, group] tuples, which this eslint version reports as
    // mutable.
    const grouped: Readonly<Record<string, readonly PathItem[]>> = R.groupBy(
      items,
      item => item.parts[0],
    )
    return R.pipe(
      R.keys(grouped),
      R.map((name): HierarchyNode => {
        const group: readonly PathItem[] = grouped[name] ?? []
        const leafItems: readonly PathItem[] = group.filter(item => item.parts.length === 1)
        const leafValue =
          leafItems.length > 0 ? R.sumBy(leafItems, item => item.value ?? 0) : undefined

        const childrenItems: readonly PathItem[] = group
          .filter(item => item.parts.length > 1)
          .map((item): PathItem => ({
            parts: item.parts.slice(1),
            value: item.value,
            rowIndex: item.rowIndex,
            ...(item.filePath !== undefined ? { filePath: item.filePath } : {}),
          }))

        const children = childrenItems.length > 0 ? buildLevel(childrenItems) : undefined

        const singleLeaf = leafItems.length === 1 && !children ? leafItems[0] : undefined

        const node: HierarchyNode = {
          name,
          ...(singleLeaf !== undefined
            ? {
                rowIndex: singleLeaf.rowIndex,
                ...(singleLeaf.filePath !== undefined ? { filePath: singleLeaf.filePath } : {}),
              }
            : getItemNotes(leafItems)),
        }

        const nodeWithValue =
          leafValue !== undefined && leafValue > 0 ? { ...node, value: leafValue } : node

        const nodeWithChildren = children ? { ...nodeWithValue, children } : nodeWithValue

        return nodeWithChildren
      }),
    )
  }

  return buildLevel(paths)
}

export function createSunburstChartOption(
  data: BasesData,
  pathProp: string,
  options?: SunburstTransformerOptions,
): EChartsOption {
  const valueProp = options?.valueProp
  const hierarchyData = buildHierarchy(data, pathProp, valueProp)

  const circularLayout = resolveCircularLayout(
    options ? { ...options, legend: false } : undefined,
    { defaultRadius: '86%' },
  )

  const seriesItem: SunburstSeriesOption = {
    type: 'sunburst',
    data: [...asSunburstData(hierarchyData)],
    colorBy: 'data',
    center: circularLayout.center,
    radius: [0, circularLayout.radius],
    label: {
      rotate: 'radial',
      fontSize: 10,
      minAngle: 10,
      overflow: 'truncate',
    },
    // One root fills the center, where a radial label is vertical. The first
    // level is for the parent node that ECharts adds.
    ...(hierarchyData.length === 1 ? { levels: [{}, { label: { rotate: 0 } }] } : {}),
    labelLayout: {
      hideOverlap: true,
    },
  }

  return {
    series: [seriesItem],
    tooltip: {
      trigger: 'item',
    },
  }
}

const TREE_LABEL_FONT_SIZE_PX = 9
const TREE_LABEL_GAP_PX = 14
const MAX_TREE_SIDE_MARGIN_PX = 200
const MAX_TREE_SIDE_MARGIN_RATIO = 0.3

function getOuterLabels(nodes: readonly HierarchyNode[]): readonly string[] {
  return nodes.flatMap((node): readonly string[] =>
    node.children ? getOuterLabels(node.children) : [node.name],
  )
}

/**
 * The root label is to the left of the tree and the leaf labels are to its right.
 * The two margins are equal, so that a radial layout stays in the center. Labels
 * that need more than the maximum margin get an ellipsis.
 */
function getTreeLabelLayout(
  roots: readonly HierarchyNode[],
  containerWidth: number | undefined,
): { readonly margin: number; readonly maxLabelWidth: number | undefined } {
  const labels: readonly string[] = [...roots.map(root => root.name), ...getOuterLabels(roots)]
  // `estimateTextWidth` is for 12 px text.
  const longestWidth =
    (Math.max(0, ...labels.map(estimateTextWidth)) * TREE_LABEL_FONT_SIZE_PX) / 12
  const neededMargin = Math.ceil(longestWidth) + TREE_LABEL_GAP_PX
  const maxMargin = Math.min(
    MAX_TREE_SIDE_MARGIN_PX,
    Math.floor((containerWidth || DEFAULT_CHART_WIDTH_PX) * MAX_TREE_SIDE_MARGIN_RATIO),
  )
  return neededMargin <= maxMargin
    ? { margin: neededMargin, maxLabelWidth: undefined }
    : { margin: maxMargin, maxLabelWidth: Math.max(0, maxMargin - TREE_LABEL_GAP_PX) }
}

export function createTreeChartOption(
  data: BasesData,
  pathProp: string,
  options?: TreeTransformerOptions,
): EChartsOption {
  const hierarchyDataRaw = buildHierarchy(data, pathProp)

  const hierarchyData =
    hierarchyDataRaw.length > 1 ? [{ name: 'Root', children: hierarchyDataRaw }] : hierarchyDataRaw

  const { margin, maxLabelWidth } = getTreeLabelLayout(hierarchyData, options?.containerWidth)

  const seriesItem: TreeSeriesOption = {
    type: 'tree',
    data: [...asTreeData(hierarchyData)],
    top: '10%',
    bottom: '10%',
    left: margin,
    right: margin,
    layout: 'orthogonal',
    symbol: 'emptyCircle',
    symbolSize: 7,
    initialTreeDepth: 3,
    animationDurationUpdate: 750,
    label: {
      position: 'left',
      verticalAlign: 'middle',
      align: 'right',
      fontSize: TREE_LABEL_FONT_SIZE_PX,
      ...(maxLabelWidth === undefined ? {} : { width: maxLabelWidth, overflow: 'truncate' }),
    },
    leaves: {
      label: {
        position: 'right',
        verticalAlign: 'middle',
        align: 'left',
      },
    },
    expandAndCollapse: true,
    animationDuration: 550,
    animationEasing: 'cubicOut',
  }

  return {
    series: [seriesItem],
    tooltip: {
      trigger: 'item',
      triggerOn: 'mousemove',
    },
  }
}
