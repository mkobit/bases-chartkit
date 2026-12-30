import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class TreemapChartView extends BaseChartView {
  readonly type = 'treemap-chart'
  getViewType(): string {
    return 'treemap-chart'
  }

  getDisplayText(): string {
    return 'Treemap'
  }

  getIcon(): string {
    return 'layout-grid'
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const pathProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)

    if (!pathProp || !valueProp) {
      return null
    }

    const commonOptions = this.getCommonTransformerOptions()
    return transformDataToChartOption(data, pathProp, valueProp, 'treemap', {
      ...commonOptions,
      rootName: commonOptions.title || t('views.treemap.root'),
    })
  }
}
