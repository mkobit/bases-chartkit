import type { ECharts, EChartsOption } from 'echarts'
import { NARROW_CHART_WIDTH_PX } from '../charts/compact-layout'
import { isRecord } from '../charts/transformers/bases-values'

export const COMPACT_WIDTH_BREAKPOINT_PX = 600
export const RESIZE_RECALC_WIDTH_DELTA_PX = 16

interface DataZoomWindow {
  readonly start?: number
  readonly end?: number
  readonly startValue?: number | string
  readonly endValue?: number | string
}

/**
 * Returns true when a container width change is large enough (or crosses the
 * width limit of a layout) to warrant recalculating chart options and label
 * layout instead of only resizing the canvas.
 */
export function shouldRecalculateLayoutOnResize(
  previousWidth: number | null,
  currentWidth: number,
): boolean {
  if (previousWidth === null) {
    return true
  }
  if (currentWidth <= 0 || previousWidth === currentWidth) {
    return false
  }
  if (
    [COMPACT_WIDTH_BREAKPOINT_PX, NARROW_CHART_WIDTH_PX].some(
      limit => previousWidth < limit !== currentWidth < limit,
    )
  ) {
    return true
  }
  return Math.abs(currentWidth - previousWidth) >= RESIZE_RECALC_WIDTH_DELTA_PX
}

function toBooleanRecord(value: unknown): Readonly<Record<string, boolean>> {
  if (!isRecord(value)) {
    return {}
  }
  const pairs = Object.entries(value).filter(
    (pair): pair is [string, boolean] => typeof pair[1] === 'boolean',
  )
  return Object.fromEntries(pairs)
}

function extractLegendSelected(legend: unknown): Readonly<Record<string, boolean>> | undefined {
  const entries = Array.isArray(legend) ? legend : legend ? [legend] : []
  const firstWithSelected = entries.find(
    (entry): entry is { readonly selected: Record<string, unknown> } =>
      isRecord(entry) && isRecord(entry['selected']),
  )
  if (!firstWithSelected) {
    return undefined
  }
  const selected = toBooleanRecord(firstWithSelected.selected)
  return Object.keys(selected).length > 0 ? selected : undefined
}

function extractDataZoomWindow(entry: unknown): DataZoomWindow | undefined {
  if (!isRecord(entry)) {
    return undefined
  }
  if (
    typeof entry['start'] === 'number' &&
    Number.isFinite(entry['start']) &&
    typeof entry['end'] === 'number' &&
    Number.isFinite(entry['end'])
  ) {
    return { start: entry['start'], end: entry['end'] }
  }
  const startValue =
    typeof entry['startValue'] === 'number' || typeof entry['startValue'] === 'string'
      ? entry['startValue']
      : undefined
  const endValue =
    typeof entry['endValue'] === 'number' || typeof entry['endValue'] === 'string'
      ? entry['endValue']
      : undefined
  if (startValue !== undefined && endValue !== undefined) {
    return { startValue, endValue }
  }
  return undefined
}

function extractDataZoomWindows(dataZoom: unknown): readonly DataZoomWindow[] {
  const entries = Array.isArray(dataZoom) ? dataZoom : dataZoom ? [dataZoom] : []
  return entries
    .map(extractDataZoomWindow)
    .filter((window): window is DataZoomWindow => window !== undefined)
}

function mergeLegendSelection(
  nextLegend: NonNullable<EChartsOption['legend']>,
  preservedSelected: Readonly<Record<string, boolean>>,
): NonNullable<EChartsOption['legend']> {
  if (Array.isArray(nextLegend)) {
    return nextLegend.map(entry =>
      isRecord(entry)
        ? {
            ...entry,
            selected: {
              ...toBooleanRecord(entry['selected']),
              ...preservedSelected,
            },
          }
        : entry,
    )
  }
  if (isRecord(nextLegend)) {
    return {
      ...nextLegend,
      selected: {
        ...toBooleanRecord(nextLegend['selected']),
        ...preservedSelected,
      },
    }
  }
  return nextLegend
}

function mergeDataZoomWindows(
  nextDataZoom: NonNullable<EChartsOption['dataZoom']>,
  preservedWindows: readonly DataZoomWindow[],
): NonNullable<EChartsOption['dataZoom']> {
  if (preservedWindows.length === 0) {
    return nextDataZoom
  }
  if (Array.isArray(nextDataZoom)) {
    return nextDataZoom.map((entry, index) => {
      const window = preservedWindows[index] ?? preservedWindows[0]
      return window && isRecord(entry) ? { ...entry, ...window } : entry
    })
  }
  const firstWindow = preservedWindows[0]
  return firstWindow && isRecord(nextDataZoom) ? { ...nextDataZoom, ...firstWindow } : nextDataZoom
}

/**
 * Preserves interactive legend selection and dataZoom state from a mounted
 * chart instance when replacing its option during a resize recalculation.
 */
export function preserveChartInteractionState(
  chart: Readonly<ECharts>,
  nextOption: Readonly<EChartsOption>,
): EChartsOption {
  const currentOption = typeof chart.getOption === 'function' ? chart.getOption() : undefined
  if (!isRecord(currentOption)) {
    return { ...nextOption }
  }

  const preservedSelected = extractLegendSelected(currentOption['legend'])
  const preservedZoomWindows = extractDataZoomWindows(currentOption['dataZoom'])

  return {
    ...nextOption,
    ...(preservedSelected && nextOption.legend
      ? { legend: mergeLegendSelection(nextOption.legend, preservedSelected) }
      : {}),
    ...(preservedZoomWindows.length > 0 && nextOption.dataZoom
      ? { dataZoom: mergeDataZoomWindows(nextOption.dataZoom, preservedZoomWindows) }
      : {}),
  }
}

/**
 * Observes container element size changes and debounces chart resize calls.
 */
export class ChartResizeController {
  private readonly observer: ResizeObserver | null
  private readonly onResize: () => void
  private readonly delayMs: number
  private resizeTimeout: ReturnType<typeof setTimeout> | null = null
  private panelEl: HTMLElement | null = null

  constructor(targetEl: HTMLElement, onResize: () => void, delayMs = 100) {
    this.onResize = onResize
    this.delayMs = delayMs
    this.observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(_entries => {
            this.trigger()
          })
        : null
    this.observer?.observe(targetEl)
  }

  /** Also observes the panel that the chart fills, because the chart does not change with it. */
  public observePanel(panelEl: HTMLElement | null): void {
    if (panelEl === this.panelEl) {
      return
    }
    if (this.panelEl) {
      this.observer?.unobserve(this.panelEl)
    }
    this.panelEl = panelEl
    if (panelEl) {
      this.observer?.observe(panelEl)
    }
  }

  public trigger(): void {
    if (this.resizeTimeout !== null) {
      clearTimeout(this.resizeTimeout)
    }
    this.resizeTimeout = setTimeout(() => {
      this.resizeTimeout = null
      this.onResize()
    }, this.delayMs)
  }

  public disconnect(): void {
    if (this.resizeTimeout !== null) {
      clearTimeout(this.resizeTimeout)
      this.resizeTimeout = null
    }
    this.observer?.disconnect()
  }
}
