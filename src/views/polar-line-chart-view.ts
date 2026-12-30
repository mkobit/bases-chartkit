import { BaseChartView } from './base-chart-view'
import type { EChartsOption } from 'echarts'
import { transformDataToChartOption } from '../charts/transformer'
import type { BasesData } from '../charts/transformers/base'

export class PolarLineChartView extends BaseChartView {
  readonly type = 'polar-line-chart'

  protected getChartOption(data: BasesData): EChartsOption | null {
    // '' is a safe fallback for the required xProp/yProp positional slots --
    // this view has no null-config guard before rendering.
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY) ?? ''
    const yProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY) ?? ''
    const seriesProp = this.getStringOption(BaseChartView.SERIES_PROP_KEY)
    const isSmooth = this.getBooleanOption('smooth') ?? false
    const hasAreaStyle = this.getBooleanOption('areaStyle') ?? false
    const isStacked = this.getBooleanOption('stack') ?? false

    return transformDataToChartOption(data, xProp, yProp, 'polarLine', {
      ...this.getCommonTransformerOptions(),
      // getCommonTransformerOptions()'s yAxisLabel default resolves
      // Y_AXIS_PROP_KEY, but polar-line's radius value comes from
      // VALUE_PROP_KEY (there's no cartesian y-axis prop here) -- same
      // override bullet-chart-view.ts uses for the same reason.
      yAxisLabel:
        this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.VALUE_PROP_KEY) ??
        yProp,
      seriesProp,
      smooth: isSmooth,
      areaStyle: hasAreaStyle,
      stack: isStacked,
    })
  }
}
