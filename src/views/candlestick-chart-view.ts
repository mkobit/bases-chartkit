import type { EChartsOption } from 'echarts'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'

export class CandlestickChartView extends BaseChartView {
  public static readonly OPEN_PROP_KEY = 'openProp'
  public static readonly CLOSE_PROP_KEY = 'closeProp'
  public static readonly LOW_PROP_KEY = 'lowProp'
  public static readonly HIGH_PROP_KEY = 'highProp'

  readonly type = 'candlestick-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)

    const openProp = this.getStringOption(CandlestickChartView.OPEN_PROP_KEY)
    const closeProp = this.getStringOption(CandlestickChartView.CLOSE_PROP_KEY)
    const lowProp = this.getStringOption(CandlestickChartView.LOW_PROP_KEY)
    const highProp = this.getStringOption(CandlestickChartView.HIGH_PROP_KEY)

    if (!xProp || !openProp || !closeProp || !lowProp || !highProp) {
      return null
    }

    return transformDataToChartOption(data, xProp, '', 'candlestick', {
      ...this.getCommonTransformerOptions(),
      openProp,
      closeProp,
      lowProp,
      highProp,
    })
  }
}
