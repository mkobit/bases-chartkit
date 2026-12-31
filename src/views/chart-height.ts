import { DEFAULT_CHART_HEIGHT_IN_NOTE } from '../constants'

/** A chart lower than this is not readable, so the panel scrolls instead. */
const MIN_HEIGHT_IN_PANEL_PX = 100

/** Higher than any panel, to see which boxes grow with their content. */
const PROBE_HEIGHT = '100000px'

/** These boxes scroll a full page, so a chart must not fill them. */
const PAGE_SCROLLERS = '.markdown-preview-view, .cm-scroller, .view-content'

const setHeight = (chartEl: HTMLElement, height: string): void => {
  chartEl.style.setProperty('height', height)
}

const getAncestors = (el: Element): readonly HTMLElement[] =>
  el.parentElement === null ? [] : [el.parentElement, ...getAncestors(el.parentElement)]

/** Finds the nearest box that clips its content and does not grow with it, for example a dashboard panel. */
function findPanel(chartEl: HTMLElement, ancestors: readonly HTMLElement[]): HTMLElement | null {
  const boxes = ancestors
    .filter(box => getComputedStyle(box).overflowY !== 'visible')
    .map(box => ({ box, emptyHeight: box.clientHeight }))
  setHeight(chartEl, PROBE_HEIGHT)
  const fixed = boxes.find(
    ({ box, emptyHeight }) => emptyHeight > 0 && box.clientHeight === emptyHeight,
  )
  return fixed === undefined || fixed.box.matches(PAGE_SCROLLERS) ? null : fixed.box
}

/** The height that is left for the chart after the toolbar, padding, and other content of the panel. */
function measureFreeHeight(chartEl: HTMLElement, panel: HTMLElement): number {
  setHeight(chartEl, `${panel.clientHeight}px`)
  return panel.clientHeight - (panel.scrollHeight - panel.clientHeight)
}

/**
 * Sets the height of a chart for which a percentage has no effect, and returns the panel around it, if there is one.
 *
 * An embedded base has no height of its own.
 * Its chart then fills the panel around the base, or uses a default height in a note.
 */
export function fitChartInPanel(chartEl: HTMLElement): HTMLElement | null {
  const ancestors = getAncestors(chartEl)
  const scrolled = ancestors
    .filter(({ scrollTop }) => scrollTop > 0)
    .map(box => ({ box, scrollTop: box.scrollTop }))

  const panel = findPanel(chartEl, ancestors)
  const freeHeight =
    panel === null || panel.querySelectorAll('.bases-echarts').length > 1
      ? 0
      : measureFreeHeight(chartEl, panel)
  const fillsPanel = freeHeight >= MIN_HEIGHT_IN_PANEL_PX
  setHeight(chartEl, fillsPanel ? `${freeHeight}px` : DEFAULT_CHART_HEIGHT_IN_NOTE)

  // The measurement changes the page height for a moment, which can move the scroll position.
  scrolled.forEach(({ box, scrollTop }) => {
    box.scrollTo({ top: scrollTop })
  })
  return panel
}
