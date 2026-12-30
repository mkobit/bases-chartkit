import type { EChartsOption } from 'echarts'
import { BaseChartView } from './base-chart-view'
import { BIN_COUNT } from './options/axis-chart-options'
import type { BasesData } from '../charts/transformers/base'
import { transformDataToChartOption } from '../charts/transformer'

export class HistogramChartView extends BaseChartView {
  readonly type = 'histogram-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    if (!data || data.length === 0) {
      return null
    }

    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)
    if (!valueProp) {
      return null
    }

    const options = {
      ...this.getCommonTransformerOptions(),
      binCount: this.readOption(BIN_COUNT),
      yAxisLabel: this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ?? 'Frequency',
      xAxisLabel:
        this.getStringOption(BaseChartView.X_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.VALUE_PROP_KEY) ??
        valueProp,
    }

    return transformDataToChartOption(data, '', valueProp, 'histogram', options)
  }
}
