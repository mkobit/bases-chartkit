import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { ForceLabelLayoutController } from './force-label-layout'
import type { ChartType } from '../charts/transformer'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class GraphChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      ['sourceProp']: t('views.graph.source_prop'),
      ['targetProp']: t('views.graph.target_prop'),
    }
  }

  readonly type: ChartType = 'graph'

  protected override initChart() {
    const chart = super.initChart()
    new ForceLabelLayoutController(chart)
    return chart
  }

  static getViewOptions(): BasesOptions[] {
    return [
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getStyleViewOptions(),
      {
        key: 'sourceProp',
        displayName: t('views.graph.source_prop'),
        type: 'property',
        placeholder: t('views.graph.source_placeholder'),
      },
      {
        key: 'targetProp',
        displayName: t('views.graph.target_prop'),
        type: 'property',
        placeholder: t('views.graph.target_placeholder'),
      },
      {
        key: 'valueProp',
        displayName: t('views.graph.value_prop'),
        type: 'property',
        placeholder: t('views.graph.value_placeholder'),
      },
      {
        key: 'categoryProp',
        displayName: t('views.graph.category_prop'),
        type: 'property',
        placeholder: t('views.graph.category_placeholder'),
      },
    ]
  }

  getChartOption(data: BasesData) {
    const sourceProp = this.getStringOption('sourceProp')
    const targetProp = this.getStringOption('targetProp')
    const valueProp = this.getStringOption('valueProp')
    const categoryProp = this.getStringOption('categoryProp')

    if (!sourceProp || !targetProp) {
      return {}
    }

    return transformDataToChartOption(data, sourceProp, targetProp, 'graph', {
      ...this.getCommonTransformerOptions(),
      valueProp,
      categoryProp,
    })
  }
}
