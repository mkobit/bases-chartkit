import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class LineChartView extends BaseChartView {
  readonly type = 'line-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)

    const smooth = this.getBooleanOption('smooth')
    const showSymbol = this.getBooleanOption('showSymbol')
    const areaStyle = this.getBooleanOption('areaStyle')

    if (typeof xProp !== 'string' || typeof yProp !== 'string') {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'line', {
      ...this.getCommonTransformerOptions(),
      smooth,
      showSymbol,
      areaStyle,
      seriesProp,
    })
  }
}
