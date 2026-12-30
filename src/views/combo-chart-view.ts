import { BaseChartView } from './base-chart-view'
import { COMBO_OVERLAY_TYPE, COMBO_PRIMARY_TYPE } from './options/axis-chart-options'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class ComboChartView extends BaseChartView {
  readonly type = 'combo-chart'

  public static readonly PRIMARY_STACK_KEY = 'primaryStack'
  public static readonly OVERLAY_PROP_KEY = 'overlayProp'
  public static readonly OVERLAY_DUAL_AXIS_KEY = 'overlayDualAxis'
  public static readonly OVERLAY_Y_AXIS_LABEL_KEY = 'overlayYAxisLabel'
  public static readonly OVERLAY_Y_AXIS_FORMAT_KEY = 'overlayYAxisFormat'
  public static readonly SMOOTH_KEY = 'smooth'
  public static readonly SHOW_SYMBOL_KEY = 'showSymbol'

  protected getChartOption(data: BasesData): EChartsOption | null {
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY)
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY)
    const seriesProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)

    if (typeof xProp !== 'string' || typeof yProp !== 'string') {
      return null
    }

    const primaryType = this.readOption(COMBO_PRIMARY_TYPE) ?? 'bar'
    const primaryStack =
      this.getBooleanOption(ComboChartView.PRIMARY_STACK_KEY) ?? seriesProp !== undefined
    const overlayProp = this.getStringOption(ComboChartView.OVERLAY_PROP_KEY)
    const overlayType = this.readOption(COMBO_OVERLAY_TYPE) ?? 'line'
    const overlayDualAxis = this.getBooleanOption(ComboChartView.OVERLAY_DUAL_AXIS_KEY) ?? true
    const overlayYAxisLabel =
      this.getStringOption(ComboChartView.OVERLAY_Y_AXIS_LABEL_KEY) ??
      this.getPropDisplayName(ComboChartView.OVERLAY_PROP_KEY)
    const overlayYAxisFormat = this.getStringOption(ComboChartView.OVERLAY_Y_AXIS_FORMAT_KEY)
    const smooth = this.getBooleanOption(ComboChartView.SMOOTH_KEY)
    const showSymbol = this.getBooleanOption(ComboChartView.SHOW_SYMBOL_KEY)

    return transformDataToChartOption(data, xProp, yProp, 'combo', {
      ...this.getCommonTransformerOptions(),
      seriesProp,
      primaryType,
      primaryStack,
      overlayProp,
      overlayType,
      overlayDualAxis,
      overlayYAxisLabel,
      overlayYAxisFormat,
      smooth,
      showSymbol,
    })
  }

  protected override getInteractivityData(): undefined {
    return undefined
  }
}
