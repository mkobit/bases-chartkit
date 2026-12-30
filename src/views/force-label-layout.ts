import type { ECharts, EChartsOption } from 'echarts'

type LabelLayoutChart = Pick<ECharts, 'isDisposed' | 'updateLabelLayout'> & {
  readonly on: (event: 'finished', handler: () => void) => unknown
}

export function hasGraphSeries(option: EChartsOption): boolean {
  const { series } = option
  const entries = Array.isArray(series) ? series : series ? [series] : []
  return entries.some(entry => entry.type === 'graph')
}

/**
 * ECharts hides overlapped labels when it renders the option, but a force layout
 * continues to move the nodes after that. This calculates the labels again when
 * the nodes stop, or after the user drags a node.
 */
export class ForceLabelLayoutController {
  private readonly chart: LabelLayoutChart
  private readonly delayMs: number
  private timeout: ReturnType<typeof setTimeout> | null = null
  // The label update draws a frame, which triggers 'finished' again.
  private skipNext = false

  constructor(chart: LabelLayoutChart, delayMs = 100) {
    this.chart = chart
    this.delayMs = delayMs
    chart.on('finished', () => {
      this.handleFinished()
    })
  }

  private handleFinished(): void {
    if (this.skipNext) {
      this.skipNext = false
      return
    }
    if (this.timeout !== null) {
      clearTimeout(this.timeout)
    }
    this.timeout = setTimeout(() => {
      this.timeout = null
      if (this.chart.isDisposed()) {
        return
      }
      this.skipNext = true
      this.chart.updateLabelLayout()
    }, this.delayMs)
  }
}
