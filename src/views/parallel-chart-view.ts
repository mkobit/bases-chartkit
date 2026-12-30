import { BaseChartView } from './base-chart-view'
import { PARALLEL_LAYOUT } from './options/other-chart-options'
import { transformDataToChartOption } from '../charts/transformer'
import type { ParallelTransformerOptions } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class ParallelChartView extends BaseChartView {
  public static readonly SMOOTH_KEY = 'smooth'
  public static readonly LINE_WIDTH_KEY = 'lineWidth'
  public static readonly LINE_OPACITY_KEY = 'lineOpacity'

  private static readonly DIMENSIONS_KEY = 'xProp'

  readonly type = 'parallel-chart'

  protected override getEmptyOrMissingConfigMessage(data: BasesData | undefined): string | null {
    const dimensions = this.getStringOption(ParallelChartView.DIMENSIONS_KEY)
    if (!dimensions?.split(',').some(dimension => dimension.trim())) {
      return t('views.common.missing_config_prompt', { options: t('views.parallel.dimensions') })
    }
    return data?.length ? null : t('views.common.empty_data_prompt')
  }

  getChartOption(data: BasesData): EChartsOption {
    const xProp = this.getStringOption(ParallelChartView.DIMENSIONS_KEY) ?? ''
    const seriesProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)
    const smooth = this.getBooleanOption(ParallelChartView.SMOOTH_KEY)
    const layout = this.readOption(PARALLEL_LAYOUT)
    const theme = this.getStringOption(BaseChartView.THEME_KEY)

    const lineWidth = this.getNumberOption(ParallelChartView.LINE_WIDTH_KEY)
    const lineOpacity = this.getNumberOption(ParallelChartView.LINE_OPACITY_KEY)

    const dims =
      typeof xProp === 'string'
        ? xProp
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0)
        : []
    const dimensionLabels = Object.fromEntries(
      dims.map(dim => [dim, this.getDisplayNameForPropertyPath(dim)]),
    )

    const options: ParallelTransformerOptions = {
      ...this.getCommonTransformerOptions(),
      seriesProp,
      dimensionLabels,
      smooth,
      layout,
      lineWidth,
      lineOpacity,
      theme,
    }

    return transformDataToChartOption(data, xProp, '', 'parallel', options)
  }
}
