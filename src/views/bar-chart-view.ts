import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'
import { buildBarChartAccessibilityText, type ChartAccessibilityText } from './chart-accessibility'

export class BarChartView extends BaseChartView {
  readonly type = 'bar-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.config.get(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.config.get(BaseChartView.SERIES_PROP_KEY)

    if (typeof xProp !== 'string' || typeof yProp !== 'string') {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'bar', {
      ...this.getCommonTransformerOptions(),
      seriesProp: typeof seriesProp === 'string' ? seriesProp : undefined,
    })
  }

  protected override getChartDisplayName(): string {
    return t('views.bar.name')
  }

  protected override getChartAccessibilityText(
    _data: BasesData | undefined,
    option: EChartsOption | null,
  ): ChartAccessibilityText {
    return buildBarChartAccessibilityText({
      title: this.getStringOption(BaseChartView.TITLE_KEY),
      description: this.getStringOption(BaseChartView.DESCRIPTION_KEY),
      xAxisLabel:
        this.getStringOption(BaseChartView.X_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.X_AXIS_PROP_KEY),
      yAxisLabel:
        this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.Y_AXIS_PROP_KEY),
      option,
      fallbackName: this.getChartDisplayName(),
    })
  }

  static getViewOptions(): BasesOptions[] {
    return [...BaseChartView.getCommonViewOptions(), ...BaseChartView.getAxisViewOptions()]
  }
}
