import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class WaterfallChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.waterfall.category_prop'),
      [BaseChartView.Y_AXIS_PROP_KEY]: t('views.waterfall.value_prop'),
    }
  }

  type = 'waterfall-chart'

  static getViewOptions(): BasesOptions[] {
    const common = BaseChartView.getCommonViewOptions()

    // Remove seriesProp as waterfall currently doesn't support grouping by series
    const options = common.filter(o => 'key' in o && o.key !== BaseChartView.SERIES_PROP_KEY)

    const xOption = options.find(o => 'key' in o && o.key === BaseChartView.X_AXIS_PROP_KEY)
    if (xOption) {
      xOption.displayName = t('views.waterfall.category_prop')
    }

    const yOption = options.find(o => 'key' in o && o.key === BaseChartView.Y_AXIS_PROP_KEY)
    if (yOption) {
      yOption.displayName = t('views.waterfall.value_prop')
    }

    return [
      ...options,
      {
        displayName: t('views.waterfall.total_prop'),
        type: 'property',
        key: BaseChartView.TOTAL_PROP_KEY,
        placeholder: t('views.waterfall.total_prop_placeholder'),
      },
      ...BaseChartView.getAxisViewOptions(),
    ]
  }

  getChartOption(data: BasesData) {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)

    if (!xProp || !yProp) {
      return null
    }

    const totalProp = this.config.get(BaseChartView.TOTAL_PROP_KEY)

    // We use 'waterfall' chart type
    return transformDataToChartOption(data, xProp, yProp, 'waterfall', {
      ...this.getCommonTransformerOptions(),
      totalProp: typeof totalProp === 'string' ? totalProp : undefined,
    })
  }
}
