import { BaseChartView } from './base-chart-view'
import { GAUGE_AGGREGATION } from './options/other-chart-options'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { parseColorBands } from '../charts/transformers/gauge'

export class GaugeChartView extends BaseChartView {
  public static readonly COLOR_BANDS_KEY = 'colorBands'

  readonly type = 'gauge-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)
    const min = this.getNumberOption(BaseChartView.MIN_VALUE_KEY)
    const max = this.getNumberOption(BaseChartView.MAX_VALUE_KEY)
    const colorBandsRaw = this.config.get(GaugeChartView.COLOR_BANDS_KEY)

    if (typeof yProp !== 'string') {
      return null
    }

    return transformDataToChartOption(data, '', yProp, 'gauge', {
      ...this.getCommonTransformerOptions(),
      min: min ?? 0,
      max: max ?? 100,
      aggregation: this.readOption(GAUGE_AGGREGATION) ?? 'sum',
      yAxisLabel: this.getPropDisplayName(BaseChartView.Y_AXIS_PROP_KEY) ?? yProp,
      colorBands: parseColorBands(colorBandsRaw),
    })
  }
}
