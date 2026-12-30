import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import type { BasesData } from '../charts/transformers/base'
import type { EChartsOption } from 'echarts'
import { transformDataToChartOption } from '../charts/transformer'
import { t } from '../lang/text'

export class PolarScatterChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.polar.angle_prop'),
      [BaseChartView.Y_AXIS_PROP_KEY]: t('views.polar.radius_prop'),
    }
  }

  type = 'polar-scatter-chart'

  getChartOption(data: BasesData): EChartsOption {
    return transformDataToChartOption(
      data,
      // '' is a safe fallback for the required xProp/yProp positional slots --
      // getChartOption has no null-config guard (unlike most other chart
      // views), so an absent/invalid config value degrades to an empty-string
      // property path (already tolerated by getNestedValue) rather than a
      // cast that silently lies about an undefined value being a string.
      this.getStringOption(BaseChartView.X_AXIS_PROP_KEY) ?? '',
      this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY) ?? '',
      'polarScatter',
      {
        ...this.getCommonTransformerOptions(),
        seriesProp: this.getStringOption(BaseChartView.SERIES_PROP_KEY),
        sizeProp: this.getStringOption(BaseChartView.SIZE_PROP_KEY),
        sizeLabel: this.getPropDisplayName(BaseChartView.SIZE_PROP_KEY),
        ...this.getVisualMapTransformerOptions(),
      },
    )
  }

  public static getViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.polar.angle_prop'),
        key: BaseChartView.X_AXIS_PROP_KEY,
        type: 'property',
      },
      {
        displayName: t('views.polar.radius_prop'),
        key: BaseChartView.Y_AXIS_PROP_KEY,
        type: 'property',
      },
      {
        displayName: t('views.polar.series_prop'),
        key: BaseChartView.SERIES_PROP_KEY,
        type: 'property',
      },
      {
        displayName: t('views.polar.size_prop'),
        key: BaseChartView.SIZE_PROP_KEY,
        type: 'property',
      },
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getVisualMapViewOptions(),
      ...BaseChartView.getHostViewOptions(),
      ...BaseChartView.getTextViewOptions(),
    ]
  }
}
