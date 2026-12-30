import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import type BarePlugin from '../main'
import { t } from '../lang/text'

export class TreemapChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.treemap.path_prop'),
      [BaseChartView.VALUE_PROP_KEY]: t('views.treemap.value_prop'),
    }
  }

  readonly type = 'treemap-chart'
  getViewType(): string {
    return 'treemap-chart'
  }

  getDisplayText(): string {
    return 'Treemap'
  }

  getIcon(): string {
    return 'layout-grid'
  }

  static getViewOptions(plugin?: BarePlugin): BasesOptions[] {
    return [
      ...BaseChartView.getHostViewOptions(plugin),
      {
        displayName: t('views.treemap.path_prop'),
        type: 'property',
        key: BaseChartView.X_AXIS_PROP_KEY, // Map to Path
        placeholder: t('views.treemap.path_placeholder'),
      },
      {
        displayName: t('views.treemap.value_prop'),
        type: 'property',
        key: BaseChartView.VALUE_PROP_KEY,
        placeholder: t('views.treemap.value_prop_placeholder'),
      },
      ...BaseChartView.getTextViewOptions(),
    ]
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const pathProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)

    if (!pathProp || !valueProp) {
      return null
    }

    const commonOptions = this.getCommonTransformerOptions()
    return transformDataToChartOption(data, pathProp, valueProp, 'treemap', {
      ...commonOptions,
      rootName: commonOptions.title || t('views.treemap.root'),
    })
  }
}
