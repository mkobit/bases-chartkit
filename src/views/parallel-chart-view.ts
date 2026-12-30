import type { BasesOptions } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { ParallelTransformerOptions } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class ParallelChartView extends BaseChartView {
  public static readonly SMOOTH_KEY = 'smooth'
  public static readonly LAYOUT_KEY = 'layout'
  public static readonly LINE_WIDTH_KEY = 'lineWidth'
  public static readonly LINE_OPACITY_KEY = 'lineOpacity'

  private static readonly DIMENSIONS_KEY = 'xProp'

  readonly type = 'parallel'

  static getViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.parallel.dimensions'),
        key: ParallelChartView.DIMENSIONS_KEY,
        type: 'text',
        placeholder: t('views.parallel.dimensions_placeholder'),
      },
      {
        displayName: t('views.parallel.series_prop'),
        key: BaseChartView.SERIES_PROP_KEY,
        type: 'property',
        placeholder: t('views.parallel.series_placeholder'),
      },
      {
        displayName: t('views.line.smooth'),
        key: ParallelChartView.SMOOTH_KEY,
        type: 'toggle',
      },
      {
        displayName: t('views.parallel.layout'),
        key: ParallelChartView.LAYOUT_KEY,
        type: 'dropdown',
        options: {
          horizontal: t('views.common.legend_orient_options.horizontal'),
          vertical: t('views.common.legend_orient_options.vertical'),
        },
      },
      {
        displayName: t('views.parallel.line_width'),
        key: ParallelChartView.LINE_WIDTH_KEY,
        type: 'text',
      },
      {
        displayName: t('views.parallel.line_opacity'),
        key: ParallelChartView.LINE_OPACITY_KEY,
        type: 'text',
        placeholder: t('views.common.opacity_placeholder'),
      },
      ...BaseChartView.getCommonViewOptions().filter(
        ({ key }) =>
          key !== BaseChartView.X_AXIS_PROP_KEY &&
          key !== BaseChartView.Y_AXIS_PROP_KEY &&
          key !== BaseChartView.SERIES_PROP_KEY,
      ),
    ]
  }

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
    const layout = this.getLiteralOption(ParallelChartView.LAYOUT_KEY, [
      'horizontal',
      'vertical',
    ] as const)
    const theme = this.getStringOption(BaseChartView.THEME_KEY)

    const lineWidthRaw = this.config.get(ParallelChartView.LINE_WIDTH_KEY)
    const lineWidth =
      typeof lineWidthRaw === 'number'
        ? lineWidthRaw
        : typeof lineWidthRaw === 'string' && !Number.isNaN(Number(lineWidthRaw))
          ? Number(lineWidthRaw)
          : undefined

    const lineOpacityRaw = this.config.get(ParallelChartView.LINE_OPACITY_KEY)
    const lineOpacity =
      typeof lineOpacityRaw === 'number'
        ? lineOpacityRaw
        : typeof lineOpacityRaw === 'string' && !Number.isNaN(Number(lineOpacityRaw))
          ? Number(lineOpacityRaw)
          : undefined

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
