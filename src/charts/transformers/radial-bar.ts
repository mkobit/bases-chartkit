import type { EChartsOption, BarSeriesOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getLegendEntry } from './legend'
import { resolveCircularLayout } from './circular-layout'
import { buildSeriesRows } from './series-rows'

export interface RadialBarTransformerOptions extends BaseTransformerOptions {
  readonly stack?: boolean
  readonly seriesProp?: string
  readonly flipAxis?: boolean
  readonly theme?: string
}

export function createRadialBarChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: RadialBarTransformerOptions,
): EChartsOption {
  const seriesProp = options?.seriesProp
  const isStacked = options?.stack
  const flipAxis = options?.flipAxis ?? false
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const {
    categories: angleAxisData,
    datasets,
    series,
  } = buildSeriesRows(data, xProp, yProp, { seriesProp, defaultSeriesName: yAxisLabel })

  const seriesOptions: ReadonlyArray<BarSeriesOption> = series.map(
    ({ name, datasetIndex }): BarSeriesOption => {
      return {
        type: 'bar',
        name,
        coordinateSystem: 'polar',
        datasetIndex,
        // polar bar series read radius/angle encode channels, not x/y —
        // with x/y no bars render even though the angleAxis still draws.
        encode: flipAxis ? { angle: 'y', radius: 'x' } : { angle: 'x', radius: 'y' },
        ...(!seriesProp ? { colorBy: 'data' as const } : {}),
        ...(isStacked ? { stack: 'total' } : {}),
      }
    },
  )

  const circularLayout = resolveCircularLayout(options, {
    defaultRadius: flipAxis ? '72%' : '75%',
  })

  const opt: EChartsOption = {
    dataset: [...datasets],
    polar: {
      center: circularLayout.center,
      radius: flipAxis ? ['22%', circularLayout.radius] : circularLayout.radius,
    },
    angleAxis: flipAxis
      ? {
          type: 'value',
          startAngle: 90,
          axisLabel: {
            showMinLabel: false,
          },
        }
      : {
          type: 'category',
          data: [...angleAxisData],
          startAngle: 90,
        },
    radiusAxis: flipAxis
      ? {
          type: 'category',
          data: [...angleAxisData],
          axisTick: {
            alignWithLabel: true,
          },
          axisLabel: {
            margin: 12,
          },
        }
      : {
          type: 'value',
          axisLabel: {
            showMinLabel: false,
          },
        },
    series: [...seriesOptions],
    tooltip: {
      trigger: 'axis',
    },
    ...getLegendEntry(options),
    ...(options?.theme ? { theme: options.theme } : {}),
  }

  return opt
}
