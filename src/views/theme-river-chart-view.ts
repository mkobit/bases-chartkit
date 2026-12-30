import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class ThemeRiverChartView extends BaseChartView {
  readonly type = 'theme-river-chart'
  getViewType(): string {
    return 'theme-river-chart'
  }

  getDisplayText(): string {
    return 'Theme river'
  }

  getIcon(): string {
    return 'waves'
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const dateProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)
    const themeProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)

    if (!dateProp || !valueProp) {
      return null
    }

    return transformDataToChartOption(data, dateProp, '', 'themeRiver', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
      themeProp: themeProp,
    })
  }
}
