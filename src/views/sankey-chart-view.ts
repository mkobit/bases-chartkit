import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import type { ChartType } from '../charts/transformer'
import { transformDataToChartOption } from '../charts/transformer'
import { hasSankeyCycle } from '../charts/transformers/sankey'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class SankeyChartView extends BaseChartView {
  readonly type = 'sankey'
  private hasCycle = false

  getChartType(): ChartType {
    return 'sankey'
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)

    if (!xProp || !yProp) {
      return null
    }

    // ECharts throws on a cycle, so do not give it the links.
    this.hasCycle = hasSankeyCycle(data, xProp, yProp)
    if (this.hasCycle) {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'sankey', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
    })
  }

  protected override applyResolvedChartOption(
    option: EChartsOption | null,
    statusMessage: string | null = null,
  ): boolean {
    if (option === null && statusMessage === null && this.hasCycle) {
      this.showStatusError(t('views.sankey.cycle_error'))
      return false
    }
    return super.applyResolvedChartOption(option, statusMessage)
  }

  static getViewOptions(): BasesOptions[] {
    return [
      ...BaseChartView.getCommonViewOptions().filter(
        o => o.key === BaseChartView.X_AXIS_PROP_KEY || o.key === BaseChartView.Y_AXIS_PROP_KEY,
      ),
      {
        displayName: t('views.sankey.value_prop'),
        key: BaseChartView.VALUE_PROP_KEY,
        type: 'property',
        placeholder: t('views.sankey.value_placeholder'),
      },
      ...BaseChartView.getStyleViewOptions(),
    ]
  }
}
