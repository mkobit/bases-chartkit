import type { BasesOptions } from 'obsidian'
import type { EChartsOption } from 'echarts'
import { BaseChartView } from './base-chart-view'
import type { BasesData } from '../charts/transformers/base'
import { transformDataToChartOption } from '../charts/transformer'
import { t } from '../lang/text'

export class HistogramChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.VALUE_PROP_KEY]: t('views.histogram.value_prop'),
    }
  }

  type = 'histogram'

  public static readonly BIN_COUNT_KEY = 'binCount'

  protected getChartOption(data: BasesData): EChartsOption | null {
    if (!data || data.length === 0) {
      return null
    }

    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)
    if (!valueProp) {
      return null
    }

    const binCountStr = this.getStringOption(HistogramChartView.BIN_COUNT_KEY)
    // Invalid or empty stays undefined so the transformer falls back to Sturges.
    const parsedBinCount = binCountStr ? parseInt(binCountStr, 10) : NaN
    const binCount =
      !Number.isNaN(parsedBinCount) && parsedBinCount > 0 ? parsedBinCount : undefined

    const options = {
      ...this.getCommonTransformerOptions(),
      binCount,
      yAxisLabel: this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ?? 'Frequency',
      xAxisLabel:
        this.getStringOption(BaseChartView.X_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.VALUE_PROP_KEY) ??
        valueProp,
    }

    return transformDataToChartOption(data, '', valueProp, 'histogram', options)
  }

  static getViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.histogram.value_prop'),
        type: 'property',
        key: BaseChartView.VALUE_PROP_KEY,
        placeholder: t('views.histogram.value_placeholder'),
      },
      {
        displayName: t('views.histogram.bin_count'),
        type: 'text',
        key: HistogramChartView.BIN_COUNT_KEY,
        placeholder: t('views.histogram.bin_count_placeholder'),
      },
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getStyleViewOptions(),
      ...BaseChartView.getAxisViewOptions(),
    ]
  }
}
