import { BaseChartView } from './base-chart-view'
import { RADAR_SHAPE } from './options/other-chart-options'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'

export class RadarChartView extends BaseChartView {
  public static readonly METRIC_PROPS_KEY = 'metricProps'
  public static readonly AREA_STYLE_KEY = 'areaStyle'
  public static readonly FILL_AREA_KEY = 'fillArea'
  public static readonly AREA_OPACITY_KEY = 'areaOpacity'

  readonly type = 'radar-chart'
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    const metricProps = this.getStringOption(RadarChartView.METRIC_PROPS_KEY)?.trim()
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.radar.indicator_prop'),
      ...(!metricProps
        ? { [BaseChartView.Y_AXIS_PROP_KEY]: t('views.radar.value_or_metrics') }
        : {}),
    }
  }

  protected override getEmptyOrMissingConfigMessage(data: BasesData | undefined): string | null {
    const metricProps = this.getStringOption(RadarChartView.METRIC_PROPS_KEY)?.trim()
    if (metricProps && metricProps.split(',').every(prop => !prop.trim())) {
      return t('views.common.missing_config_prompt', { options: t('views.radar.metric_props') })
    }
    return super.getEmptyOrMissingConfigMessage(data)
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.config.get(BaseChartView.X_AXIS_PROP_KEY)
    const metricPropsRaw = this.config.get(RadarChartView.METRIC_PROPS_KEY)

    if (typeof xProp !== 'string') {
      return null
    }

    const shape = this.readOption(RADAR_SHAPE)
    const areaStyle = this.getBooleanOption(RadarChartView.AREA_STYLE_KEY)
    const fillArea = this.getBooleanOption(RadarChartView.FILL_AREA_KEY)
    const areaOpacity = this.getNumberOption(RadarChartView.AREA_OPACITY_KEY)
    const styleOptions = {
      ...(shape !== undefined ? { shape } : {}),
      ...(areaStyle !== undefined ? { areaStyle } : {}),
      ...(fillArea !== undefined ? { fillArea } : {}),
      ...(areaOpacity !== undefined ? { areaOpacity } : {}),
    }

    // One row per entity with a metric per column (e.g. one row per
    // character with Strength/Intelligence/Agility columns) — each metric
    // becomes a radar axis, xProp names each series.
    if (typeof metricPropsRaw === 'string' && metricPropsRaw.trim().length > 0) {
      const metricProps = metricPropsRaw
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0)
      const metricLabels = Object.fromEntries(
        metricProps.map(prop => [prop, this.getDisplayNameForPropertyPath(prop)]),
      )
      return metricProps.length === 0
        ? null
        : transformDataToChartOption(data, xProp, '', 'radar', {
            ...this.getCommonTransformerOptions(),
            ...styleOptions,
            metricProps,
            metricLabels,
          })
    }

    const yProp = this.config.get(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.config.get(BaseChartView.SERIES_PROP_KEY)

    return typeof yProp !== 'string'
      ? null
      : transformDataToChartOption(data, xProp, yProp, 'radar', {
          ...this.getCommonTransformerOptions(),
          ...styleOptions,
          seriesProp: typeof seriesProp === 'string' ? seriesProp : undefined,
        })
  }
}
