import { BaseChartView } from './base-chart-view'
import type { BasesData } from '../charts/transformers/base'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import { t } from '../lang/text'

export class BulletChartView extends BaseChartView {
  public static readonly TARGET_PROP_KEY = 'targetProp'
  public static readonly RANGE_LOW_PROP_KEY = 'rangeLowProp'
  public static readonly RANGE_MID_PROP_KEY = 'rangeMidProp'
  public static readonly RANGE_HIGH_PROP_KEY = 'rangeHighProp'

  readonly type = 'bullet-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const categoryProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)
    const targetProp = this.getStringOption(BulletChartView.TARGET_PROP_KEY)
    const rangeLowProp = this.getStringOption(BulletChartView.RANGE_LOW_PROP_KEY)
    const rangeMidProp = this.getStringOption(BulletChartView.RANGE_MID_PROP_KEY)
    const rangeHighProp = this.getStringOption(BulletChartView.RANGE_HIGH_PROP_KEY)

    if (!categoryProp || !valueProp) {
      return null
    }

    return transformDataToChartOption(data, categoryProp, valueProp, 'bullet', {
      ...this.getCommonTransformerOptions(),
      yAxisLabel:
        this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.VALUE_PROP_KEY) ??
        valueProp,
      targetLabel:
        this.getPropDisplayName(BulletChartView.TARGET_PROP_KEY) ??
        t('views.bullet.target_series_name'),
      targetProp,
      rangeLowProp,
      rangeMidProp,
      rangeHighProp,
    })
  }
}
