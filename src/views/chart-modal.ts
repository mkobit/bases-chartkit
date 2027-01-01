import * as obsidian from 'obsidian'
import type { App } from 'obsidian'
import { Modal } from 'obsidian'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { getChartLocale } from '../lang/i18n'
import { t } from '../lang/text'
import {
  applyChartAccessibility,
  buildDefaultChartAccessibilityText,
  type ChartAccessibilityText,
} from './chart-accessibility'
import { respectMotionPreference } from '../charts/reduced-motion'
import { cleanTooltipMarkup, prepareChartOption } from '../charts/safe-option'
import { ForceLabelLayoutController, hasGraphSeries } from './force-label-layout'

export class ChartModal extends Modal {
  private chart: echarts.ECharts | null = null
  private rafId: number | null = null
  private isClosed = false
  private readonly option: EChartsOption
  private readonly theme: string | undefined
  private readonly accessibility: ChartAccessibilityText | undefined

  constructor(
    app: App,
    option: EChartsOption,
    theme?: string,
    accessibility?: ChartAccessibilityText,
  ) {
    super(app)
    this.option = option
    this.theme = theme
    this.accessibility = accessibility
  }

  override onOpen() {
    this.isClosed = false
    const { contentEl } = this
    contentEl.empty()

    contentEl.addClass('bases-chart-modal')

    const chartContainer = contentEl.createDiv({ cls: 'bases-echarts-container' })
    const chartEl = chartContainer.createDiv({ cls: 'bases-echarts' })
    const summaryEl = chartContainer.createDiv({ cls: 'bases-chart-sr-only' })
    const accessibility =
      this.accessibility ??
      buildDefaultChartAccessibilityText({
        option: this.option,
        fallbackName: t('views.common.chart_name_default'),
      })
    applyChartAccessibility(chartEl, summaryEl, accessibility)

    // Wait for layout paint
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null
      if (this.isClosed) {
        return
      }
      this.chart = echarts.init(chartEl, this.theme, { locale: getChartLocale() })
      if (hasGraphSeries(this.option)) {
        new ForceLabelLayoutController(this.chart)
      }
      this.chart.setOption(
        prepareChartOption(
          respectMotionPreference(this.option, chartEl),
          this.chart,
          markup => cleanTooltipMarkup(markup, chartEl.ownerDocument),
          obsidian.sanitizeHTMLToDom,
        ),
      )

      activeWindow.addEventListener('resize', this.handleResize)
    })
  }

  override onClose() {
    this.isClosed = true
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    activeWindow.removeEventListener('resize', this.handleResize)
    this.chart?.dispose()
    this.chart = null
    this.contentEl.empty()
  }

  private handleResize = () => {
    this.chart?.resize()
  }
}

export function openChartFullscreenModal(
  app: App,
  option: EChartsOption | null,
  theme: string | undefined,
  accessibility?: ChartAccessibilityText,
): void {
  if (!option) {
    return
  }
  new ChartModal(app, option, theme, accessibility).open()
}
