import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class CalendarChartView extends BaseChartView {
  readonly type = 'calendar-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const dateProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)

    if (!dateProp) {
      return null
    }

    return transformDataToChartOption(data, dateProp, '', 'calendar', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
      ...this.getVisualMapTransformerOptions(),
    })
  }
}
