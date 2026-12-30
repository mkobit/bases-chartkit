import type { EChartsOption, LineSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getLegendEntry } from './legend'
import { getTitleOption } from './title'
import { resolveCircularLayout } from './circular-layout'
import { buildSeriesRows } from './series-rows'

export interface PolarLineTransformerOptions extends BaseTransformerOptions {
  readonly stack?: boolean
  readonly smooth?: boolean
  readonly areaStyle?: boolean
  readonly seriesProp?: string
}

export function createPolarLineChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: PolarLineTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const isStacked = options?.stack
  const isSmooth = options?.smooth
  const hasAreaStyle = options?.areaStyle
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const {
    categories: angleAxisData,
    datasets,
    series,
  } = buildSeriesRows(data, xProp, yProp, { seriesProp, defaultSeriesName: yAxisLabel })

  const seriesOptions: ReadonlyArray<LineSeriesOption> = series.map(
    ({ name, datasetIndex }): LineSeriesOption => {
      return {
        type: 'line',
        name,
        coordinateSystem: 'polar',
        datasetIndex,
        encode: { angle: 'x', radius: 'y' },
        smooth: isSmooth ?? false,
        ...(hasAreaStyle ? { areaStyle: {} } : {}),
        ...(isStacked ? { stack: 'total' } : {}),
      }
    },
  )

  const title = getTitleOption(options)
  const circularLayout = resolveCircularLayout(options)

  const opt: EChartsOption = {
    dataset: [...datasets],
    ...(title ? { title } : {}),
    // Angle/radius carry no axis chrome unlike a cartesian chart, so without a
    // name a first-time reader has no label for what's being encoded (bck-aie.27
    // feedback: "i dont know what to look for here"). Center and radius also
    // adapt to surrounding title/subtitle/legend chrome so outer ring labels
    // do not collide with them.
    polar: {
      center: circularLayout.center,
      radius: circularLayout.radius,
    },
    angleAxis: {
      type: 'category',
      data: [...angleAxisData],
      startAngle: 90,
      name: xAxisLabel,
    },
    radiusAxis: {
      name: yAxisLabel,
    },
    series: [...seriesOptions],
    tooltip: {
      trigger: 'axis',
    },
    ...getLegendEntry(options),
  }

  return opt
}
