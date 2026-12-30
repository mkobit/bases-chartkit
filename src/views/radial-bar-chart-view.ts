import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class RadialBarChartView extends BaseChartView {
  readonly type = 'radial-bar-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.config.get(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.config.get(BaseChartView.SERIES_PROP_KEY)
    const isStacked = this.getBooleanOption('stack') ?? false
    const flipAxis = this.getBooleanOption(BaseChartView.FLIP_AXIS_KEY) ?? false

    if (typeof xProp !== 'string' || typeof yProp !== 'string') {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'radialBar', {
      ...this.getCommonTransformerOptions(),
      seriesProp: typeof seriesProp === 'string' ? seriesProp : undefined,
      stack: isStacked,
      flipAxis,
    })
  }
}
