import { BaseChartView } from './base-chart-view'
import { ForceLabelLayoutController } from './force-label-layout'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'

export class GraphChartView extends BaseChartView {
  readonly type = 'graph-chart'

  protected override initChart() {
    const chart = super.initChart()
    new ForceLabelLayoutController(chart)
    return chart
  }

  getChartOption(data: BasesData) {
    const sourceProp = this.getStringOption('sourceProp')
    const targetProp = this.getStringOption('targetProp')
    const valueProp = this.getStringOption('valueProp')
    const categoryProp = this.getStringOption('categoryProp')

    if (!sourceProp || !targetProp) {
      return {}
    }

    return transformDataToChartOption(data, sourceProp, targetProp, 'graph', {
      ...this.getCommonTransformerOptions(),
      valueProp,
      categoryProp,
    })
  }
}
