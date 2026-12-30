import type { EChartsOption } from 'echarts'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'
import { BaseChartView } from './base-chart-view'

const SOURCE_PROP_KEY = 'sourceProp'
const TARGET_PROP_KEY = 'targetProp'

export class ChordChartView extends BaseChartView {
  readonly type = 'chord-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const sourceProp = this.getStringOption(SOURCE_PROP_KEY)
    const targetProp = this.getStringOption(TARGET_PROP_KEY)
    if (!sourceProp || !targetProp) {
      return null
    }

    return transformDataToChartOption(data, sourceProp, targetProp, 'chord', {
      ...this.getCommonTransformerOptions(),
      valueProp: this.getStringOption(BaseChartView.VALUE_PROP_KEY),
    })
  }
}
