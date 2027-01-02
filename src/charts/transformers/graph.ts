import type { EChartsOption, GraphSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { extractFilePath, getNestedValue, isRecord, minMax, safeToString } from './bases-values'
import { formatValue } from './formatters'
import { getLegendOption, getSideLegendInset, resolveLegendPosition } from './legend'
import { getNodeFilePaths } from './link-notes'
import { getCategoricalColor } from './palette'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import * as R from 'remeda'

export interface GraphTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string // For edge weight
  readonly categoryProp?: string // For node category
  readonly theme?: string
}

export interface GraphTooltipParam {
  readonly name: string
  readonly value?: unknown
}

export function formatGraphTooltip(param: GraphTooltipParam, valueFormat: string): string {
  const rawValue =
    isRecord(param.value) && 'value' in param.value ? param.value['value'] : param.value
  return rawValue !== undefined && rawValue !== null && !Number.isNaN(Number(rawValue))
    ? `${escapeTooltipText(param.name)} : ${escapeTooltipText(formatValue(rawValue, valueFormat))}`
    : escapeTooltipText(param.name)
}

const DEFAULT_NODE_SYMBOL_SIZE = 20
const MIN_NODE_SYMBOL_SIZE = 16
const MAX_NODE_SYMBOL_SIZE = 32
export const MAX_GRAPH_NODES = 500
export const GRAPH_FORCE_ANIMATION_NODE_LIMIT = 200

type GraphLinkRow = Readonly<{
  source: string
  target: string
  value: number | undefined
  category: string | undefined
  filePath?: string
}>

type GraphLink = Readonly<{
  source: string
  target: string
  value?: number
  filePath?: string
}>

type GraphNodeRef = Readonly<{
  name: string
  category: string | undefined
}>

type GraphNode = Readonly<{
  name: string
  category?: string
  symbolSize: number
  draggable: boolean
  filePaths?: readonly string[]
  itemStyle?: Readonly<{
    color: string
  }>
}>

type GraphCategory = Readonly<{
  name: string
}>

type GraphNodeWeightEntry = Readonly<{
  name: string
  weight: number
}>

function computeNodeSymbolSizes(
  nodeNames: readonly string[],
  links: ReadonlyArray<GraphLink>,
): Readonly<Record<string, number>> {
  const hasWeights = links.some(l => l.value !== undefined)
  return !hasWeights
    ? R.fromKeys(nodeNames, _name => DEFAULT_NODE_SYMBOL_SIZE)
    : ((): Readonly<Record<string, number>> => {
        const groupedWeights: Readonly<Record<string, number>> = R.pipe(
          links,
          R.flatMap((l): readonly GraphNodeWeightEntry[] => {
            const weight = l.value ?? 0
            return [
              { name: l.source, weight },
              { name: l.target, weight },
            ]
          }),
          R.groupBy(entry => entry.name),
          R.mapValues((entries: readonly GraphNodeWeightEntry[]) =>
            R.sumBy(entries, e => e.weight),
          ),
        )
        const weightsByNode: Readonly<Record<string, number>> = R.fromKeys(
          nodeNames,
          name => groupedWeights[name] ?? 0,
        )
        const weightRange = minMax(R.values(weightsByNode))
        const minWeight = weightRange?.min ?? 0
        const maxWeight = weightRange?.max ?? 0

        return maxWeight <= minWeight
          ? R.fromKeys(nodeNames, _name => DEFAULT_NODE_SYMBOL_SIZE)
          : R.mapValues(weightsByNode, weight =>
              Math.round(
                MIN_NODE_SYMBOL_SIZE +
                  ((weight - minWeight) / (maxWeight - minWeight)) *
                    (MAX_NODE_SYMBOL_SIZE - MIN_NODE_SYMBOL_SIZE),
              ),
            )
      })()
}

export function createGraphChartOption(
  data: BasesData,
  sourceProp: string,
  targetProp: string,
  options?: GraphTransformerOptions,
): EChartsOption {
  const valueProp = options?.valueProp
  const categoryProp = options?.categoryProp

  const processedData: ReadonlyArray<GraphLinkRow> = R.pipe(
    data,
    R.map((item): GraphLinkRow | null => {
      const sourceRaw = getNestedValue(item, sourceProp)
      const targetRaw = getNestedValue(item, targetProp)

      return sourceRaw !== null &&
        sourceRaw !== undefined &&
        targetRaw !== null &&
        targetRaw !== undefined
        ? ((): GraphLinkRow => {
            const source = safeToString(sourceRaw)
            const target = safeToString(targetRaw)

            const valNum = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
            const val = Number.isNaN(valNum) ? undefined : valNum

            const cRaw = categoryProp ? getNestedValue(item, categoryProp) : undefined
            const cat = cRaw !== undefined && cRaw !== null ? safeToString(cRaw) : undefined

            const filePath = extractFilePath(item)

            return {
              source,
              target,
              value: val,
              category: cat,
              ...(filePath !== undefined ? { filePath } : {}),
            }
          })()
        : null
    }),
    R.filter((x): x is NonNullable<typeof x> => x !== null),
  )

  const links: ReadonlyArray<GraphLink> = R.map(
    processedData,
    ({ source, target, value, filePath }): GraphLink => ({
      source,
      target,
      ...(value !== undefined ? { value } : {}),
      ...(filePath !== undefined ? { filePath } : {}),
    }),
  )

  const sources: ReadonlyArray<GraphNodeRef> = R.map(processedData, (x): GraphNodeRef => ({
    name: x.source,
    category: x.category,
  }))
  const targets: ReadonlyArray<GraphNodeRef> = R.map(processedData, (x): GraphNodeRef => ({
    name: x.target,
    category: undefined,
  })) // Target categories unknown from this link unless it appears as source elsewhere

  const groupedNodes: Readonly<Record<string, readonly GraphNodeRef[]>> = R.pipe(
    [...sources, ...targets],
    R.groupBy(x => x.name),
  )

  const allNodeNames: readonly string[] = R.pipe(R.keys(groupedNodes), R.take(MAX_GRAPH_NODES))
  const allowedNodeSet: ReadonlySet<string> = new Set<string>(allNodeNames)
  const boundedLinks: ReadonlyArray<GraphLink> = links.filter(
    l => allowedNodeSet.has(l.source) && allowedNodeSet.has(l.target),
  )

  const symbolSizes = computeNodeSymbolSizes(allNodeNames, boundedLinks)
  const nodeFilePaths = getNodeFilePaths(processedData)

  // Merge nodes by name, preferring the one with category
  const nodesData: ReadonlyArray<GraphNode> = allNodeNames.map((name): GraphNode => {
    const group: ReadonlyArray<GraphNodeRef> = groupedNodes[name] ?? []
    const withCat = group.find(x => x.category !== undefined)
    const filePaths = nodeFilePaths[name] ?? []
    return {
      name,
      ...(withCat?.category !== undefined ? { category: withCat.category } : {}),
      symbolSize: symbolSizes[name] ?? DEFAULT_NODE_SYMBOL_SIZE,
      draggable: true,
      ...(filePaths.length > 0 ? { filePaths } : {}),
    }
  })

  const categoriesList: readonly string[] = R.pipe(
    nodesData,
    R.map(x => x.category),
    R.filter((x): x is string => x !== undefined),
    R.unique(),
    R.sortBy(x => x),
  )

  const hasCategories = categoriesList.length > 0

  const finalNodesData: ReadonlyArray<GraphNode> = R.map(nodesData, (node): GraphNode =>
    node.category !== undefined
      ? node
      : {
          ...node,
          itemStyle: { color: getCategoricalColor(node.name) },
        },
  )

  const categoriesData: ReadonlyArray<GraphCategory> = R.map(
    categoriesList,
    (name): GraphCategory => ({ name }),
  )

  const legendPosition = resolveLegendPosition(options)
  const sideInset =
    options?.legend && hasCategories ? getSideLegendInset(categoriesList, options) : 0

  const seriesItem: GraphSeriesOption = {
    type: 'graph',
    // The force layout pulls nodes to the center of this box.
    ...(legendPosition === 'right' ? { left: 0, right: sideInset } : {}),
    ...(legendPosition === 'left' ? { left: sideInset, right: 0 } : {}),
    layout: 'force',
    data: [...finalNodesData],
    links: [...boundedLinks],
    categories: [...categoriesData],
    roam: true,
    label: {
      show: true,
      position: 'right',
      formatter: '{b}',
      // Without this, the label of one node takes the pointer from a node below it.
      silent: true,
    },
    labelLayout: {
      hideOverlap: true,
    },
    scaleLimit: {
      min: 0.4,
      max: 2,
    },
    lineStyle: {
      color: 'source',
      curveness: 0.3,
    },
    emphasis: {
      focus: 'adjacency',
      lineStyle: {
        width: 10,
      },
    },
    force: {
      // Without this, ECharts uses random start positions, and the same data gives a
      // different layout each time.
      initLayout: 'circular',
      repulsion: 100,
      edgeLength: 100,
      layoutAnimation: finalNodesData.length <= GRAPH_FORCE_ANIMATION_NODE_LIMIT,
    },
  }

  const valueFormat = options?.valueFormat

  const opt: EChartsOption = {
    tooltip:
      valueFormat !== undefined
        ? {
            formatter: asTooltipFormatter((param: GraphTooltipParam) =>
              formatGraphTooltip(param, valueFormat),
            ),
          }
        : {},
    ...(getLegendOption(options) && hasCategories
      ? {
          legend: {
            data: [...categoriesList],
            ...getLegendOption(options),
          },
        }
      : {}),
    ...(options?.theme ? { theme: options.theme } : {}),
    series: [seriesItem],
  }

  return opt
}
