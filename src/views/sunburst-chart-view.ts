import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class SunburstChartView extends BaseChartView {
  readonly type = 'sunburst-chart'
  getViewType(): string {
    return 'sunburst-chart'
  }

  getDisplayText(): string {
    return 'Sunburst'
  }

  getIcon(): string {
    return 'disc'
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const pathProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)

    if (!pathProp) {
      return null
    }

    return transformDataToChartOption(data, pathProp, '', 'sunburst', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
    })
  }
}
