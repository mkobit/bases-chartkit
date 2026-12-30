import type { EChartsOption, SankeySeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { hasDirectedCycle } from './dag-cycle'
import { parseFlowLinks, type FlowLink } from './flow-links'
import { getNodeFilePaths } from './link-notes'
import * as R from 'remeda'

export interface SankeyTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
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
): readonly FlowLink[] {
  // ECharts' sankey series throws ("Self link is not allowed") on any
  // source === target row -- drop those rather than crashing the render.
  return parseFlowLinks(data, sourceProp, targetProp, valueProp).filter(
    link => link.source !== link.target,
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
