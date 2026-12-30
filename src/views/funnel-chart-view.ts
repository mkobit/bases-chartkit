import { BaseChartView } from './base-chart-view'
import { FUNNEL_ALIGN, FUNNEL_SORT } from './options/other-chart-options'
import { transformDataToChartOption } from '../charts/transformer'
import type { FunnelTransformerOptions } from '../charts/transformers/funnel'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class FunnelChartView extends BaseChartView {
  public static readonly GAP_KEY = 'gap'
  public static readonly BORDER_RADIUS_KEY = 'borderRadius'

  readonly type = 'funnel-chart'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.config.get(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)

    if (typeof xProp !== 'string' || typeof yProp !== 'string') {
      return null
    }

    const sort = this.readOption(FUNNEL_SORT)
    const funnelAlign = this.readOption(FUNNEL_ALIGN)
    const theme = this.getStringOption(BaseChartView.THEME_KEY)

    const gap = this.getNumberOption(FunnelChartView.GAP_KEY)
    const borderRadius = this.getNumberOption(FunnelChartView.BORDER_RADIUS_KEY)

    const options: FunnelTransformerOptions = {
      ...this.getCommonTransformerOptions(),
      ...(sort ? { sort } : {}),
      ...(funnelAlign ? { funnelAlign } : {}),
      ...(gap !== undefined ? { gap } : {}),
      ...(borderRadius !== undefined ? { borderRadius } : {}),
      ...(theme ? { theme } : {}),
    }

    return transformDataToChartOption(data, xProp, yProp, 'funnel', options)
  }
}
