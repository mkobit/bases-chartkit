import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class HeatmapChartView extends BaseChartView {
  readonly type = 'heatmap-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.config.get(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)
    const valueProp = this.config.get(BaseChartView.VALUE_PROP_KEY)

    if (typeof xProp !== 'string' || typeof yProp !== 'string' || typeof valueProp !== 'string') {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'heatmap', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
      valueLabel: this.getPropDisplayName(BaseChartView.VALUE_PROP_KEY),
      ...this.getVisualMapTransformerOptions(),
    })
  }
}
