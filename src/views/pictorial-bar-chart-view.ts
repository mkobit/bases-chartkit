import { BaseChartView } from './base-chart-view'
import { SYMBOL_REPEAT, SYMBOL_SIZE } from './options/axis-chart-options'
import type { BasesData } from '../charts/transformers/base'
import type { PictorialBarTransformerOptions } from '../charts/transformers/pictorial-bar'
import { transformDataToChartOption } from '../charts/transformer'

export class PictorialBarChartView extends BaseChartView {
  readonly type = 'pictorial-bar-chart'

  getChartOption(data: BasesData) {
    // '' is a safe fallback for the required xProp/yProp positional slots --
    // this view has no null-config guard before rendering.
    const xProp = this.getStringOption(BaseChartView.X_AXIS_PROP_KEY) ?? ''
    const yProp = this.getStringOption(BaseChartView.Y_AXIS_PROP_KEY) ?? ''

    const options: PictorialBarTransformerOptions = {
      ...this.getCommonTransformerOptions(),
      seriesProp: this.getStringOption(BaseChartView.SERIES_PROP_KEY),
      symbol: this.getStringOption('symbol'),
      symbolRepeat: this.readOption(SYMBOL_REPEAT),
      symbolClip: this.getBooleanOption('symbolClip'),
      symbolSize: this.readOption(SYMBOL_SIZE),
    }

    return transformDataToChartOption(data, xProp, yProp, 'pictorialBar', options)
  }
}
