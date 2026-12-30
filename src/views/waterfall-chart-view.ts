import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'

export class WaterfallChartView extends BaseChartView {
  readonly type = 'waterfall-chart'

  getChartOption(data: BasesData) {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)

    if (!xProp || !yProp) {
      return null
    }

    const totalProp = this.config.get(BaseChartView.TOTAL_PROP_KEY)

    // We use 'waterfall' chart type
    return transformDataToChartOption(data, xProp, yProp, 'waterfall', {
      ...this.getCommonTransformerOptions(),
      totalProp: typeof totalProp === 'string' ? totalProp : undefined,
    })
  }
}
