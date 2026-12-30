import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class ThemeRiverChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.theme_river.date_prop'),
      [BaseChartView.VALUE_PROP_KEY]: t('views.theme_river.value_prop'),
    }
  }

  readonly type = 'theme-river-chart'
  getViewType(): string {
    return 'theme-river-chart'
  }

  getDisplayText(): string {
    return 'Theme river'
  }

  getIcon(): string {
    return 'waves'
  }

  static getViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.theme_river.date_prop'),
        type: 'property',
        key: BaseChartView.X_AXIS_PROP_KEY,
        placeholder: t('views.theme_river.date_placeholder'),
      },
      {
        displayName: t('views.theme_river.value_prop'),
        type: 'property',
        key: BaseChartView.VALUE_PROP_KEY,
        placeholder: t('views.theme_river.value_placeholder'),
      },
      {
        displayName: t('views.theme_river.theme_prop'),
        type: 'property',
        key: BaseChartView.SERIES_PROP_KEY,
        placeholder: t('views.theme_river.theme_placeholder'),
      },
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getAxisViewOptions().filter(opt => opt.key === BaseChartView.FLIP_AXIS_KEY),
      ...BaseChartView.getHostViewOptions(),
      ...BaseChartView.getTextViewOptions(),
    ]
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const dateProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY)
    const themeProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)

    if (!dateProp || !valueProp) {
      return null
    }

    return transformDataToChartOption(data, dateProp, '', 'themeRiver', {
      ...this.getCommonTransformerOptions(),
      valueProp: valueProp,
      themeProp: themeProp,
    })
  }
}
