import type { EChartsOption, EffectScatterSeriesOption } from 'echarts'
import type { BasesData } from './base'
import { PROGRESSIVE_SERIES_OPTIONS } from './base'
import { getLegendEntry } from './legend'
import { buildScatterPointParts } from './scatter-points'
import type { ScatterPointOptions } from './scatter-points'

export type EffectScatterTransformerOptions = ScatterPointOptions

export function createEffectScatterChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: EffectScatterTransformerOptions,
): EChartsOption {
  const parts = buildScatterPointParts(data, xProp, yProp, options)

  const series: ReadonlyArray<EffectScatterSeriesOption> = parts.series.map(
    (point): EffectScatterSeriesOption => ({
      name: point.name,
      type: 'effectScatter',
      ...PROGRESSIVE_SERIES_OPTIONS,
      datasetIndex: point.datasetIndex,
      encode: { x: 'x', y: 'y', tooltip: [...point.tooltipDimensions] },
    }),
  )

  return {
    dataset: [...parts.datasets],
    xAxis: {
      ...(parts.isNumericX
        ? { type: 'value' }
        : { type: 'category', data: [...parts.xCategories] }),
      name: options?.xAxisLabel ?? xProp,
      splitLine: { show: true },
      axisLabel: {
        rotate: options?.xAxisLabelRotate ?? 0,
        hideOverlap: true,
      },
    },
    yAxis: {
      type: 'value',
      name: options?.yAxisLabel ?? yProp,
      splitLine: { show: true },
    },
    series: [...series],
    tooltip: parts.tooltip,
    ...getLegendEntry(options),
    ...(parts.visualMap ? { visualMap: parts.visualMap } : {}),
  }
}
