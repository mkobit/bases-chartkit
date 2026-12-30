import type { EChartsOption } from 'echarts'
import type { BasesOptions } from 'obsidian'
import { transformDataToChartOption, type ChartType } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'
import { BaseChartView } from './base-chart-view'

const SOURCE_PROP_KEY = 'sourceProp'
const TARGET_PROP_KEY = 'targetProp'

export class ChordChartView extends BaseChartView {
  readonly type: ChartType = 'chord'

  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [SOURCE_PROP_KEY]: t('views.chord.source_prop'),
      [TARGET_PROP_KEY]: t('views.chord.target_prop'),
    }
  }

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

  static getViewOptions(): BasesOptions[] {
    return [
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getStyleViewOptions(),
      {
        key: SOURCE_PROP_KEY,
        displayName: t('views.chord.source_prop'),
        type: 'property',
        placeholder: t('views.chord.source_placeholder'),
      },
      {
        key: TARGET_PROP_KEY,
        displayName: t('views.chord.target_prop'),
        type: 'property',
        placeholder: t('views.chord.target_placeholder'),
      },
      {
        key: BaseChartView.VALUE_PROP_KEY,
        displayName: t('views.chord.value_prop'),
        type: 'property',
        placeholder: t('views.chord.value_placeholder'),
      },
    ]
  }
}
