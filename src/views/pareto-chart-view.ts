import { BaseChartView } from './base-chart-view'
import type { BasesData } from '../charts/transformers/base'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'

export class ParetoChartView extends BaseChartView {
  readonly type = 'pareto-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)

    if (!xProp || !yProp) {
      return null
    }

    const options = this.getCommonTransformerOptions()

    return transformDataToChartOption(data, xProp, yProp, 'pareto', options)
  }
}
