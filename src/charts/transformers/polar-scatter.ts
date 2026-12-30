import type { EChartsOption, ScatterSeriesOption } from 'echarts'
import type { BasesData } from './base'
import { LARGE_SERIES_OPTIONS } from './base'
import { resolveCircularLayout } from './circular-layout'
import { getLegendEntry } from './legend'
import { buildScatterPointParts } from './scatter-points'
import type { ScatterPointOptions } from './scatter-points'

export type PolarScatterTransformerOptions = ScatterPointOptions

export function createPolarScatterChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: PolarScatterTransformerOptions,
): EChartsOption {
  const parts = buildScatterPointParts(data, xProp, yProp, options)
  const hasVisualMap = parts.visualMap !== undefined
  const circularLayout = resolveCircularLayout(options, {
    hasTopVisualMap: hasVisualMap && options?.visualMapTop !== undefined,
    hasBottomVisualMap: hasVisualMap && options?.visualMapTop === undefined,
  })

  const series: ReadonlyArray<ScatterSeriesOption> = parts.series.map(
    (point): ScatterSeriesOption => ({
      name: point.name,
      type: 'scatter',
      coordinateSystem: 'polar',
      ...LARGE_SERIES_OPTIONS,
      datasetIndex: point.datasetIndex,
      encode: { angle: 'x', radius: 'y', tooltip: [...point.tooltipDimensions] },
    }),
  )

  return {
    dataset: [...parts.datasets],
    polar: {
      center: circularLayout.center,
      radius: circularLayout.radius,
    },
    angleAxis: {
      ...(parts.isNumericX
        ? { type: 'value' }
        : { type: 'category', data: [...parts.xCategories] }),
      startAngle: 90,
      splitLine: { show: true },
      axisLabel: { hideOverlap: true },
    },
    radiusAxis: {
      type: 'value',
      splitLine: { show: true },
    },
    series: [...series],
    tooltip: parts.tooltip,
    ...getLegendEntry(options),
    ...(parts.visualMap ? { visualMap: parts.visualMap } : {}),
  }
}
