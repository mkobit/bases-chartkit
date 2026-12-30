import type { EChartsOption } from 'echarts'
import { t } from '../lang/text'

export interface ChartAccessibilityText {
  readonly name: string
  readonly summary?: string
}

export interface DefaultChartAccessibilityInput {
  readonly title?: string | undefined
  readonly description?: string | undefined
  readonly option: EChartsOption | null
  readonly fallbackName: string
}

export interface BarChartAccessibilityInput {
  readonly title?: string | undefined
  readonly description?: string | undefined
  readonly xAxisLabel?: string | undefined
  readonly yAxisLabel?: string | undefined
  readonly option: EChartsOption | null
  readonly fallbackName: string
}

interface ExtractedOptionTitle {
  readonly text?: string
  readonly subtext?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function normalizeAccessibleText(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function extractOptionTitleText(option: EChartsOption | null): ExtractedOptionTitle {
  if (!option || !option.title) {
    return {}
  }

  const titleCandidates: readonly unknown[] = Array.isArray(option.title)
    ? option.title
    : [option.title]

  const firstText = titleCandidates
    .map(item => (isRecord(item) ? normalizeAccessibleText(item['text']) : undefined))
    .find((val): val is string => val !== undefined)

  const firstSubtext = titleCandidates
    .map(item => (isRecord(item) ? normalizeAccessibleText(item['subtext']) : undefined))
    .find((val): val is string => val !== undefined)

  return {
    ...(firstText !== undefined ? { text: firstText } : {}),
    ...(firstSubtext !== undefined ? { subtext: firstSubtext } : {}),
  }
}

function findCategoryDataLength(axisValue: unknown): number | undefined {
  if (!axisValue) {
    return undefined
  }
  const axes: readonly unknown[] = Array.isArray(axisValue) ? axisValue : [axisValue]
  const categoryAxis = axes.find(
    (axis): axis is Record<string, unknown> =>
      isRecord(axis) && axis['type'] === 'category' && Array.isArray(axis['data']),
  )
  if (categoryAxis && Array.isArray(categoryAxis['data'])) {
    return categoryAxis['data'].length
  }
  const axisWithData = axes.find(
    (axis): axis is Record<string, unknown> => isRecord(axis) && Array.isArray(axis['data']),
  )
  return axisWithData && Array.isArray(axisWithData['data'])
    ? axisWithData['data'].length
    : undefined
}

export function extractCategoryCount(option: EChartsOption | null): number {
  if (!option) {
    return 0
  }
  return findCategoryDataLength(option.xAxis) ?? findCategoryDataLength(option.yAxis) ?? 0
}

export function buildDefaultChartAccessibilityText(
  input: DefaultChartAccessibilityInput,
): ChartAccessibilityText {
  const optionTitle = extractOptionTitleText(input.option)
  const name = normalizeAccessibleText(input.title) ?? optionTitle.text ?? input.fallbackName
  const summary = normalizeAccessibleText(input.description) ?? optionTitle.subtext
  return {
    name,
    ...(summary !== undefined ? { summary } : {}),
  }
}

export function buildBarChartAccessibilityText(
  input: BarChartAccessibilityInput,
): ChartAccessibilityText {
  const optionTitle = extractOptionTitleText(input.option)
  const name = normalizeAccessibleText(input.title) ?? optionTitle.text ?? input.fallbackName
  const cleanDescription = normalizeAccessibleText(input.description) ?? optionTitle.subtext
  const cleanX = normalizeAccessibleText(input.xAxisLabel)
  const cleanY = normalizeAccessibleText(input.yAxisLabel)
  const categoryCount = input.option ? extractCategoryCount(input.option) : 0

  const dataSummary =
    !input.option || categoryCount === 0
      ? t('views.bar.aria_summary_empty')
      : cleanX && cleanY
        ? categoryCount === 1
          ? t('views.bar.aria_summary_with_axes_singular', { yAxis: cleanY, xAxis: cleanX })
          : t('views.bar.aria_summary_with_axes_plural', {
              yAxis: cleanY,
              xAxis: cleanX,
              count: categoryCount,
            })
        : categoryCount === 1
          ? t('views.bar.aria_summary_with_count_singular')
          : t('views.bar.aria_summary_with_count_plural', { count: categoryCount })

  const summary = cleanDescription
    ? /[.!?]$/.test(cleanDescription)
      ? `${cleanDescription} ${dataSummary}`
      : `${cleanDescription}. ${dataSummary}`
    : dataSummary

  return {
    name,
    summary,
  }
}

function createSummaryElementId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bases-chart-summary-${crypto.randomUUID()}`
  }
  return `bases-chart-summary-${Math.random().toString(36).slice(2, 10)}`
}

function setOptionalAttribute(el: HTMLElement, name: string, value: string): void {
  if (typeof el.setAttribute === 'function') {
    el.setAttribute(name, value)
  }
}

function removeOptionalAttribute(el: HTMLElement, name: string): void {
  if (typeof el.removeAttribute === 'function') {
    el.removeAttribute(name)
  }
}

function setElementText(el: HTMLElement, text: string): void {
  if (typeof el.setText === 'function') {
    el.setText(text)
    return
  }
  Reflect.set(el, 'textContent', text)
}

export function applyChartAccessibility(
  chartEl: HTMLElement,
  summaryEl: HTMLElement,
  accessibility: ChartAccessibilityText,
): void {
  setOptionalAttribute(chartEl, 'role', 'img')
  setOptionalAttribute(chartEl, 'aria-label', accessibility.name)

  const existingId = normalizeAccessibleText(summaryEl.id)
  const summaryId = existingId ?? createSummaryElementId()
  if (!existingId) {
    setOptionalAttribute(summaryEl, 'id', summaryId)
  }

  const summary = normalizeAccessibleText(accessibility.summary)
  if (summary) {
    setElementText(summaryEl, summary)
    setOptionalAttribute(chartEl, 'aria-describedby', summaryId)
    return
  }

  setElementText(summaryEl, '')
  removeOptionalAttribute(chartEl, 'aria-describedby')
}
