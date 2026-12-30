import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'

export class GanttChartView extends BaseChartView {
  readonly type = 'gantt-chart'

  static readonly TASK_PROP_KEY = 'taskProp'
  static readonly START_PROP_KEY = 'startProp'
  static readonly END_PROP_KEY = 'endProp'
  protected getChartOption(data: BasesData): EChartsOption | null {
    const taskProp = this.config.get(GanttChartView.TASK_PROP_KEY)
    const startProp = this.config.get(GanttChartView.START_PROP_KEY)
    const endProp = this.config.get(GanttChartView.END_PROP_KEY)
    const seriesProp = this.config.get(BaseChartView.SERIES_PROP_KEY)

    if (
      typeof taskProp !== 'string' ||
      typeof startProp !== 'string' ||
      typeof endProp !== 'string'
    ) {
      return null
    }

    return transformDataToChartOption(data, taskProp, '', 'gantt', {
      ...this.getCommonTransformerOptions(),
      taskProp,
      startProp,
      endProp,
      seriesProp: typeof seriesProp === 'string' ? seriesProp : undefined,
    })
  }
}
