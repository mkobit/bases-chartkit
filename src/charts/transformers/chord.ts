import type { ChordSeriesOption, EChartsOption } from 'echarts'
import * as R from 'remeda'
import type { BaseTransformerOptions, BasesData } from './base'
import { resolveCircularLayout } from './circular-layout'
import { parseFlowLinks, type FlowLink } from './flow-links'
import { formatGraphTooltip, type GraphTooltipParam } from './graph'
import { getLegendEntry } from './legend'
import { getNodeFilePaths } from './link-notes'
import { asTooltipFormatter } from './tooltip'

export interface ChordTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
}

interface ChordNode {
  readonly name: string
  readonly filePaths?: readonly string[]
}

const RING_WIDTH_PERCENT = 6
const COMPACT_WIDTH_PX = 600
// Names are outside the ring, so a narrow chart needs a smaller ring.
const COMPACT_RADIUS_PERCENT = 56
const COMPACT_LABEL_GAP_PX = 10

export function createChordChartOption(
  data: BasesData,
  sourceProp: string,
  targetProp: string,
  options?: ChordTransformerOptions,
): EChartsOption {
  // A negative flow has no width, and it makes the ring segments overlap.
  const links: readonly FlowLink[] = parseFlowLinks(
    data,
    sourceProp,
    targetProp,
    options?.valueProp,
  ).filter(link => link.value >= 0)
  const nodeFilePaths = getNodeFilePaths(links)

  const nodes: readonly ChordNode[] = R.pipe(
    links,
    R.flatMap((link): readonly string[] => [link.source, link.target]),
    R.unique(),
    R.map((name): ChordNode => {
      const filePaths = nodeFilePaths[name] ?? []
      return filePaths.length > 0 ? { name, filePaths } : { name }
    }),
  )

  const layout = resolveCircularLayout(options, {
    defaultRadius: '74%',
    sideLegendRadius: '62%',
  })
  const width = options?.containerWidth
  const isCompact = width !== undefined && width > 0 && width < COMPACT_WIDTH_PX
  const outerRadius = isCompact
    ? Math.min(COMPACT_RADIUS_PERCENT, Number.parseFloat(layout.radius))
    : Number.parseFloat(layout.radius)

  const seriesItem: ChordSeriesOption = {
    type: 'chord',
    data: [...nodes],
    links: [...links],
    center: [...layout.center],
    radius: [`${outerRadius - RING_WIDTH_PERCENT}%`, `${outerRadius}%`],
    minAngle: 2,
    label: {
      show: true,
      ...(isCompact
        ? {
            width: Math.floor((width / 2) * (1 - outerRadius / 100)) - COMPACT_LABEL_GAP_PX,
            overflow: 'truncate' as const,
          }
        : {}),
    },
    lineStyle: {
      color: 'source',
      opacity: 0.45,
    },
    emphasis: {
      focus: 'adjacency',
      lineStyle: {
        opacity: 0.8,
      },
    },
  }

  const valueFormat = options?.valueFormat

  return {
    tooltip: {
      trigger: 'item',
      ...(valueFormat !== undefined
        ? {
            formatter: asTooltipFormatter((param: GraphTooltipParam) =>
              formatGraphTooltip(param, valueFormat),
            ),
          }
        : {}),
    },
    ...getLegendEntry(options),
    series: [seriesItem],
  }
}
