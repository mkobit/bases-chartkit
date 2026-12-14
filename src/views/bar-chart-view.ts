import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'
import { buildBarChartAccessibilityText, type ChartAccessibilityText } from './chart-accessibility'

export class BarChartView extends BaseChartView {
  readonly type = 'bar-chart'

  protected override getEmptyOrMissingConfigMessage(data: BasesData | undefined): string | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)
    const hasX = Boolean(xProp && xProp.trim().length > 0)
    const hasY = Boolean(yProp && yProp.trim().length > 0)

    if (!hasX && !hasY) {
      return t('views.bar.missing_axes_prompt')
    }
    if (!hasX) {
      return t('views.bar.missing_x_axis_prompt')
    }
    if (!hasY) {
      return t('views.bar.missing_y_axis_prompt')
    }
    if (!data || data.length === 0) {
      return t('views.bar.empty_data_prompt')
    }

    return null
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)

    if (!xProp || xProp.trim().length === 0 || !yProp || yProp.trim().length === 0) {
      return null
    }

    return transformDataToChartOption(data, xProp, yProp, 'bar', {
      ...this.getCommonTransformerOptions(),
      seriesProp: seriesProp && seriesProp.trim().length > 0 ? seriesProp : undefined,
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
