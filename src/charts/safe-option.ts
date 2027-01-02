import { format, time, type ECharts, type EChartsOption } from 'echarts'
import { isRecord } from './transformers/bases-values'

const TOOLTIP_TAGS = new Set(['b', 'br', 'div', 'em', 'i', 'p', 'small', 'span', 'strong', 'u'])
// These properties preserve chart markers and value colors without accepting CSS URLs.
const TOOLTIP_STYLES = [
  'background-color',
  'border-radius',
  'color',
  'display',
  'height',
  'margin-left',
  'margin-right',
  'vertical-align',
  'width',
] as const

function isHtmlElement(node: Node): node is HTMLElement {
  return (
    node.nodeType === Node.ELEMENT_NODE &&
    'namespaceURI' in node &&
    node.namespaceURI === 'http://www.w3.org/1999/xhtml'
  )
}

function copyTooltipElement(doc: Document, source: HTMLElement): HTMLElement {
  const element = doc.createElement(source.localName)
  TOOLTIP_STYLES.forEach(property => {
    element.style.setProperty(property, source.style.getPropertyValue(property))
    return element
  })
  element.append(...Array.from(source.childNodes).flatMap(child => copyTooltipNode(doc, child)))
  return element
}

function copyTooltipNode(doc: Document, source: Node): readonly Node[] {
  return source.nodeType === Node.TEXT_NODE
    ? [doc.createTextNode(source.textContent ?? '')]
    : isHtmlElement(source) && TOOLTIP_TAGS.has(source.localName)
      ? [copyTooltipElement(doc, source)]
      : []
}

export function cleanTooltipMarkup(markup: string, doc: Document): string {
  // Parse in a document without a browsing context. Only newly created,
  // allowlisted elements leave that document.
  const inert = doc.implementation.createHTMLDocument()
  // eslint-disable-next-line no-unsanitized/method -- This range belongs to an inert document, and the parsed nodes stay there.
  const fragment = inert.createRange().createContextualFragment(markup)
  const output = doc.createElement('div')
  output.append(...Array.from(fragment.childNodes).flatMap(child => copyTooltipNode(doc, child)))
  return output.innerHTML
}

type MutableTooltipContent = {
  readonly chart: Readonly<ECharts> | undefined
} & {
  readonly cleanMarkup: (markup: string) => string
} & {
  readonly sanitize: ((markup: string) => DocumentFragment) | undefined
}

function invokeMethod(target: unknown, name: string, args: readonly unknown[] = []): unknown {
  const method = isRecord(target) ? target[name] : undefined
  return typeof method === 'function' ? Reflect.apply(method, target, args) : undefined
}

function renderTooltip(markup: string, context: MutableTooltipContent): HTMLElement | string {
  const { chart, cleanMarkup, sanitize } = context
  const safeMarkup = cleanMarkup(markup)
  // Reading the current component also covers timeline, media, and theme options.
  // If the model is unavailable, the sanitized string works in either renderer.
  const tooltip = invokeMethod(invokeMethod(chart, 'getModel'), 'getComponent', ['tooltip'])
  return !chart ||
    !sanitize ||
    !tooltip ||
    invokeMethod(tooltip, 'get', ['renderMode']) === 'richText' ||
    !safeMarkup
    ? safeMarkup
    : wrapTooltipFragment(chart.getDom().ownerDocument, sanitize(safeMarkup))
}

function wrapTooltipFragment(doc: Document, fragment: DocumentFragment): HTMLElement {
  const element = doc.createElement('div')
  element.append(fragment)
  return element
}

function isTemplateParam(value: unknown): value is Record<string, unknown> & { $vars: string[] } {
  return (
    isRecord(value) &&
    Array.isArray(value['$vars']) &&
    value['$vars'].every((key: unknown) => typeof key === 'string')
  )
}

function formatTooltipTemplate(
  template: string,
  params: unknown,
  chart: Readonly<ECharts>,
): string {
  const entries: readonly unknown[] = Array.isArray(params) ? params : [params]
  const first = entries[0]
  const isTimeAxis =
    isRecord(first) && typeof first['axisType'] === 'string' && first['axisType'].includes('time')
  const useUtc =
    isTimeAxis && invokeMethod(invokeMethod(chart, 'getModel'), 'get', ['useUTC']) === true
  const markup = isTimeAxis ? time.format(first['axisValue'], template, useUtc) : template
  const templateParams = entries.map(entry => (isTemplateParam(entry) ? entry : { $vars: [] }))
  return format.formatTpl(markup, templateParams, true)
}

function cleanTooltipRecord(
  value: Readonly<Record<string, unknown>>,
  context: MutableTooltipContent,
): Readonly<Record<string, unknown>> {
  const { formatter, extraCssText: _extraCssText, position, ...rest } = value
  const { chart, cleanMarkup } = context
  // Keep named positions without ECharts assembling an HTML arrow from styles.
  const option =
    'position' in value
      ? {
          ...rest,
          position: typeof position === 'string' ? (_point: unknown) => position : position,
        }
      : rest
  // A registered theme can render in multiple charts. Keep its sanitized
  // template so ECharts can format it with each chart's own options.
  return typeof formatter === 'string'
    ? {
        ...option,
        formatter:
          formatter === ''
            ? formatter
            : chart
              ? (params: unknown) =>
                  renderTooltip(formatTooltipTemplate(formatter, params, chart), context)
              : cleanMarkup(formatter),
      }
    : typeof formatter === 'function'
      ? {
          ...option,
          formatter: (
            params: unknown,
            ticket: string,
            callback: (id: string, html: string | HTMLElement) => unknown,
          ) => {
            const clean = (html: unknown) =>
              typeof html === 'string' ? renderTooltip(html, context) : undefined
            const result: unknown = Reflect.apply(formatter, undefined, [
              params,
              ticket,
              (id: string, html: unknown) => callback(id, clean(html) ?? ''),
            ])
            return clean(result)
          },
        }
      : option
}

function cleanTooltip(value: unknown, context: MutableTooltipContent): unknown {
  return Array.isArray(value)
    ? value.map((entry: unknown) => cleanTooltip(entry, context))
    : typeof value === 'string' && value !== ''
      ? cleanTooltipRecord({ formatter: value }, context)
      : isRecord(value)
        ? cleanTooltipRecord(value, context)
        : value
}

function cleanEntry(key: string, value: unknown, context: MutableTooltipContent): unknown {
  // Dataset rows can have arbitrary column names.
  const nested = key === 'dataset' ? value : walkOptions(value, context)
  return key === 'title'
    ? filterLinks(nested, titleLinkKeys)
    : key === 'series' || key === 'treemap' || key === 'sunburst'
      ? filterSeriesLinks(nested)
      : cleanRenderEntry(key, nested, context)
}

function cleanRenderEntry(key: string, nested: unknown, context: MutableTooltipContent): unknown {
  return key === 'tooltip'
    ? cleanTooltip(nested, context)
    : key === 'feature' && isRecord(nested) && 'dataView' in nested
      ? { ...nested, dataView: { show: false } }
      : nested
}

const titleLinkKeys = new Set(['link', 'sublink'])
const itemLinkKeys = new Set(['link'])
const allowedLinkProtocols = new Set(['http:', 'https:', 'obsidian:'])

function isAllowedLink(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    URL.canParse(value) &&
    allowedLinkProtocols.has(new URL(value).protocol)
  )
}

function filterLinks(value: unknown, keys: ReadonlySet<string>): unknown {
  return mapOptionRecords(value, record => {
    const entries = Object.entries(record)
    const allowed = entries.filter(([key, entry]) => !keys.has(key) || isAllowedLink(entry))
    return allowed.length === entries.length ? record : Object.fromEntries(allowed)
  })
}

function filterTreeItems(value: unknown): unknown {
  return mapOptionRecords(filterLinks(value, itemLinkKeys), record =>
    mapOptionField(record, 'children', filterTreeItems),
  )
}

function filterSeriesLinks(value: unknown): unknown {
  return mapOptionRecords(value, series =>
    series['type'] === undefined || series['type'] === 'treemap' || series['type'] === 'sunburst'
      ? filterTreeSeries(series)
      : series,
  )
}

function filterTreeSeries(
  series: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  const links = Object.entries(series).filter(
    ([key, value]) => key !== 'link' || isAllowedLink(value),
  )
  const validSeries =
    links.length === Object.keys(series).length ? series : Object.fromEntries(links)
  const withItems = mapOptionField(validSeries, 'data', filterTreeItems)
  return mapOptionField(withItems, 'levels', levels => filterLinks(levels, itemLinkKeys))
}

function mapOptionField(
  record: Readonly<Record<string, unknown>>,
  field: string,
  transform: (value: unknown) => unknown,
): Readonly<Record<string, unknown>> {
  const current = record[field]
  const next = transform(current)
  return current === next ? record : { ...record, [field]: next }
}

function mapOptionRecords(
  value: unknown,
  transform: (record: Readonly<Record<string, unknown>>) => unknown,
): unknown {
  return Array.isArray(value)
    ? mapChangedEntries(value, entry => mapOptionRecords(entry, transform))
    : isRecord(value)
      ? transform(value)
      : value
}

function walkRecord(
  value: Readonly<Record<string, unknown>>,
  context: MutableTooltipContent,
): Readonly<Record<string, unknown>> {
  const changes = Object.entries(value).flatMap(([key, entry]) => {
    const next = cleanEntry(key, entry, context)
    return Object.is(next, entry) ? [] : [[key, next]]
  })
  return changes.length === 0 ? value : { ...value, ...Object.fromEntries(changes) }
}

function mapChangedEntries(
  entries: readonly unknown[],
  transform: (value: unknown) => unknown,
): readonly unknown[] {
  const changes = new Map(
    entries.flatMap((entry, index) => {
      const result = transform(entry)
      return Object.is(result, entry) ? [] : [[index, result] as const]
    }),
  )
  return changes.size === 0
    ? entries
    : entries.map((entry, index) => (changes.has(index) ? changes.get(index) : entry))
}

function walkOptions(value: unknown, context: MutableTooltipContent): unknown {
  return Array.isArray(value)
    ? mapChangedEntries(value, entry => walkOptions(entry, context))
    : isRecord(value) &&
        (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
      ? walkRecord(value, context)
      : value
}

export function prepareChartOption(
  option: EChartsOption,
  chart: ECharts,
  cleanMarkup: (markup: string) => string,
  sanitize: (markup: string) => DocumentFragment,
): EChartsOption {
  return {
    ...option,
    ...walkRecord(option, {
      cleanMarkup,
      chart,
      sanitize,
    }),
  }
}

export function prepareChartTheme(theme: object, cleanMarkup: (markup: string) => string): object {
  return isRecord(theme)
    ? walkRecord(theme, { cleanMarkup, chart: undefined, sanitize: undefined })
    : theme
}
