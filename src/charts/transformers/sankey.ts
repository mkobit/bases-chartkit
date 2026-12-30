import type { EChartsOption, SankeySeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { extractFilePath, getNestedValue, safeToString } from './bases-values'
import { hasDirectedCycle } from './dag-cycle'
import { getNodeFilePaths } from './link-notes'
import * as R from 'remeda'

export interface SankeyTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
}

interface SankeyLink {
  readonly source: string
  readonly target: string
  readonly value: number
  readonly filePath?: string
}

interface SankeyNode {
  readonly name: string
  readonly filePaths?: readonly string[]
}

function buildLinks(
  data: BasesData,
  sourceProp: string,
  targetProp: string,
  valueProp?: string,
): readonly SankeyLink[] {
  return R.pipe(
    data,
    R.map((item): SankeyLink | null => {
      const sourceRaw = getNestedValue(item, sourceProp)
      const targetRaw = getNestedValue(item, targetProp)

      return sourceRaw !== null &&
        sourceRaw !== undefined &&
        targetRaw !== null &&
        targetRaw !== undefined
        ? ((): SankeyLink => {
            const source = safeToString(sourceRaw)
            const target = safeToString(targetRaw)

            const valNum = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
            const value = Number.isNaN(valNum) ? 1 : valNum

            const filePath = extractFilePath(item)

            return { source, target, value, ...(filePath !== undefined ? { filePath } : {}) }
          })()
        : null
    }),
    R.filter((x): x is SankeyLink => x !== null),
    // ECharts' sankey series throws ("Self link is not allowed") on any
    // source === target row -- drop those rather than crashing the render.
    R.filter(link => link.source !== link.target),
  )
}

// ECharts' sankey series requires a DAG and throws ("sankey is a directed
// acyclic graph") at render time otherwise -- callers must check this before
// handing links to ECharts, since a cycle can't be filtered row-by-row the
// way a self-loop can.
export function hasSankeyCycle(data: BasesData, sourceProp: string, targetProp: string): boolean {
  return hasDirectedCycle(buildLinks(data, sourceProp, targetProp))
}

export function createSankeyChartOption(
  data: BasesData,
  sourceProp: string,
  targetProp: string,
  options?: SankeyTransformerOptions,
): EChartsOption {
  const links = buildLinks(data, sourceProp, targetProp, options?.valueProp)

  const nodeFilePaths = getNodeFilePaths(links)

  const nodes: readonly SankeyNode[] = R.pipe(
    links,
    R.flatMap((l): readonly string[] => [l.source, l.target]),
    R.unique(),
    R.map((name): SankeyNode => {
      const filePaths = nodeFilePaths[name] ?? []
      return filePaths.length > 0 ? { name, filePaths } : { name }
    }),
  )

  const seriesItem: SankeySeriesOption = {
    type: 'sankey',
    data: [...nodes],
    links: [...links],
    emphasis: {
      focus: 'adjacency',
    },
    label: {
      show: true,
    },
  }

  return {
    tooltip: {
      trigger: 'item',
      triggerOn: 'mousemove',
    },
    series: [seriesItem],
  }
}
