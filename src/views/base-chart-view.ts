import type {
  BasesPropertyId,
  QueryController,
  BasesOptions,
  HoverParent,
  HoverPopover,
  UserEvent,
} from 'obsidian'
import { BasesView, ExtraButtonComponent, Keymap, Menu, Notice, Platform } from 'obsidian'
import * as echarts from 'echarts'
import type BarePlugin from '../main'
import type { EChartsOption } from 'echarts'
import type {
  BasesData,
  BaseTransformerOptions,
  VisualMapOptions,
} from '../charts/transformers/base'
import { isRecord } from '../charts/transformers/bases-values'
import { openChartFullscreenModal } from './chart-modal'
import {
  applyChartAccessibility,
  buildDefaultChartAccessibilityText,
  type ChartAccessibilityText,
} from './chart-accessibility'
import {
  ChartResizeController,
  preserveChartInteractionState,
  shouldRecalculateLayoutOnResize,
} from './chart-resize'
import { getChartLocale } from '../lang/i18n'
import { t } from '../lang/text'
import { applyOptionOverride, type OptionOverrideError } from '../charts/option-override'
import {
  resolveThemeContext,
  OBSIDIAN_AUTO_THEME_NAME,
  type ResolvedThemeContext,
} from '../charts/obsidian-theme'
import { respectMotionPreference } from '../charts/reduced-motion'
import { copyChartAsPng, resolveExportBackgroundColor } from '../charts/export-png'
import * as R from 'remeda'
import { DEFAULT_CHART_HEIGHT_IN_NOTE, DEFAULT_MAX_CHART_ROWS } from '../constants'
import {
  extractTargetFilePaths,
  extractRawMouseEvent,
  resolveSourceNoteFile,
  populateDisambiguationMenu,
} from '../charts/interactivity'

function isUserEvent(value: unknown): value is UserEvent {
  return typeof value === 'object' && value !== null
}

// Each window has its own `MouseEvent` and `HTMLElement`. Before Obsidian 1.16,
// `instanceof` is false for the events and elements of a popout window.
function isMouseEvent(event: UserEvent): event is MouseEvent {
  return event.instanceOf(MouseEvent)
}

export function formatEChartsErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message
  }
  if (typeof err === 'string' && err.trim().length > 0) {
    return err
  }
  return fallback
}

// Theme names that work without a custom theme in the plugin settings.
const BUILT_IN_THEME_NAMES: readonly string[] = ['default', 'dark']

export abstract class BaseChartView extends BasesView implements HoverParent {
  public hoverPopover: HoverPopover | null = null
  readonly scrollEl: HTMLElement
  readonly containerEl: HTMLElement
  readonly toolbarEl: HTMLElement
  readonly chartEl: HTMLElement
  readonly summaryEl: HTMLElement
  readonly statusEl: HTMLElement
  readonly truncationEl: HTMLElement
  readonly plugin: BarePlugin
  protected chart: echarts.ECharts | null = null
  private appliedTheme: string | undefined
  private resizeController: ChartResizeController | null = null
  private visibilityObserver: IntersectionObserver | null = null
  private isVisible = true
  private isDirty = false
  private lastRenderedWidth: number | null = null
  private isFullScreenGeneration = false
  private lastOptionOverrideErrorMessage: string | null = null

  public static readonly X_AXIS_PROP_KEY = 'xAxisProp'
  public static readonly Y_AXIS_PROP_KEY = 'yAxisProp'
  public static readonly SERIES_PROP_KEY = 'seriesProp'
  public static readonly LEGEND_KEY = 'showLegend'
  public static readonly LEGEND_POSITION_KEY = 'legendPosition'
  public static readonly LEGEND_ORIENT_KEY = 'legendOrient'
  public static readonly HEIGHT_KEY = 'height'
  public static readonly THEME_KEY = 'theme'
  public static readonly ECHARTS_OPTION_KEY = 'echartsOption'
  public static readonly TITLE_KEY = 'title'
  public static readonly DESCRIPTION_KEY = 'description'

  public static readonly SIZE_PROP_KEY = 'sizeProp'
  public static readonly MIN_VALUE_KEY = 'minVal'
  public static readonly MAX_VALUE_KEY = 'maxVal'
  public static readonly VALUE_PROP_KEY = 'valueProp'
  public static readonly TOTAL_PROP_KEY = 'totalProp'
  public static readonly VALUE_FORMAT_KEY = 'valueFormat'

  public static readonly X_AXIS_LABEL_KEY = 'xAxisLabel'
  public static readonly Y_AXIS_LABEL_KEY = 'yAxisLabel'
  public static readonly X_AXIS_FORMAT_KEY = 'xAxisFormat'
  public static readonly Y_AXIS_FORMAT_KEY = 'yAxisFormat'
  public static readonly X_AXIS_LABEL_ROTATE_KEY = 'xAxisLabelRotate'
  public static readonly FLIP_AXIS_KEY = 'flipAxis'

  public static readonly VISUAL_MAP_MIN_KEY = 'visualMapMin'
  public static readonly VISUAL_MAP_MAX_KEY = 'visualMapMax'
  public static readonly VISUAL_MAP_COLOR_KEY = 'visualMapColor'
  public static readonly VISUAL_MAP_ORIENT_KEY = 'visualMapOrient'
  public static readonly VISUAL_MAP_TYPE_KEY = 'visualMapType'

  constructor(
    controller: Readonly<QueryController>,
    scrollEl: Readonly<HTMLElement>,
    plugin: Readonly<BarePlugin>,
  ) {
    super(controller)
    this.scrollEl = scrollEl
    this.plugin = plugin
    this.scrollEl.classList.add('bases-chart-scroll-container')
    this.containerEl = this.scrollEl.createDiv({ cls: 'bases-echarts-container' })
    this.toolbarEl = this.containerEl.createDiv({ cls: 'bases-chart-toolbar' })
    // BasesView extends Component (not ItemView), so Obsidian provides no
    // supported API for registering actions directly on the Bases pane toolbar.
    // Instead, chart views expose an in-view toolbar affordance and an Obsidian command.
    new ExtraButtonComponent(this.toolbarEl)
      .setIcon('copy')
      .setTooltip(t('views.common.copy_png'))
      .onClick(() => {
        void this.copyAsPng()
      })
    new ExtraButtonComponent(this.toolbarEl)
      .setIcon('expand')
      .setTooltip(t('views.common.fullscreen'))
      .onClick(() => {
        this.openFullScreen()
      })
    this.chartEl = this.containerEl.createDiv({ cls: 'bases-echarts' })
    this.statusEl = this.containerEl.createDiv({ cls: 'bases-echarts-prompt bases-echarts-hidden' })
    this.truncationEl = this.containerEl.createDiv({
      cls: 'bases-chart-truncation bases-echarts-hidden',
    })
    if (typeof this.truncationEl.setAttribute === 'function') {
      this.truncationEl.setAttribute('role', 'status')
    }
    this.summaryEl = this.containerEl.createDiv({ cls: 'bases-chart-sr-only' })
    applyChartAccessibility(this.chartEl, this.summaryEl, {
      name: this.getChartDisplayName(),
    })
  }

  override onload(): void {
    this.plugin.registerChartView(this)
    this.registerDomEvent(this.containerEl, 'focusin', () => {
      this.plugin.setActiveChartView(this)
    })
    this.registerDomEvent(this.containerEl, 'click', () => {
      this.plugin.setActiveChartView(this)
    })

    this.registerEvent(this.app.workspace.on('css-change', this.updateChartTheme, this))

    this.resizeController = new ChartResizeController(this.containerEl, () => {
      // Only resize/recalculate an already-mounted chart. Don't initiate the
      // first render from a ResizeObserver — `this.config` isn't set until
      // Obsidian invokes the BasesView lifecycle (which calls `onDataUpdated`).
      this.handleContainerResize()
    })

    if (typeof IntersectionObserver !== 'undefined') {
      this.visibilityObserver = new IntersectionObserver(entries => {
        const latest = entries.at(-1)
        if (!latest) {
          return
        }
        this.isVisible = latest.isIntersecting
        if (this.isVisible && this.isDirty && this.config && !this.isContainerHidden()) {
          this.isDirty = false
          this.renderChart()
        }
      })
      this.visibilityObserver.observe(this.containerEl)
    }
  }

  override onunload() {
    this.plugin.unregisterChartView(this)
    this.resizeController?.disconnect()
    this.resizeController = null
    this.visibilityObserver?.disconnect()
    this.visibilityObserver = null
    this.isVisible = true
    this.isDirty = false
    this.lastRenderedWidth = null
    this.lastOptionOverrideErrorMessage = null
    this.chart?.dispose()
    this.chart = null
    this.hoverPopover = null
  }

  onResize(): void {
    this.resizeController?.trigger()
  }

  onDataUpdated(): void {
    if (this.isContainerHidden()) {
      this.isDirty = true
      return
    }
    this.isDirty = false
    this.renderChart()
  }

  protected getBooleanOption(key: string): boolean | undefined {
    const val = this.config.get(key)
    return typeof val === 'boolean' ? val : undefined
  }

  protected getStringOption(key: string): string | undefined {
    const val = this.config.get(key)
    return typeof val === 'string' ? val : undefined
  }

  protected getNumberOption(key: string): number | undefined {
    const val = this.config.get(key)
    if (typeof val === 'number') {
      return Number.isNaN(val) ? undefined : val
    }
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val)
      return Number.isNaN(parsed) ? undefined : parsed
    }
    return undefined
  }

  protected getStringOrNumberOption(key: string): string | number | undefined {
    const val = this.config.get(key)
    if (typeof val === 'number') {
      return Number.isNaN(val) ? undefined : val
    }
    if (typeof val === 'string' && val.trim() !== '') {
      return val
    }
    return undefined
  }

  // Bases dropdown values are stored as arbitrary user-editable YAML (the
  // `.base` file), not validated against the dropdown's own `options` map --
  // narrows to one of the caller's allowed literals, falling back to
  // `undefined` (same "invalid -> absent" contract as getStringOption above)
  // instead of trusting an unchecked cast from `unknown`.
  protected getLiteralOption<T extends string>(key: string, allowed: readonly T[]): T | undefined {
    const val = this.config.get(key)
    return typeof val === 'string' ? allowed.find(a => a === val) : undefined
  }

  // Falls back to undefined (not the raw property path) so callers can chain
  // further fallbacks.
  protected getPropDisplayName(key: string): string | undefined {
    const propertyId = this.config.getAsPropertyId(key)
    return propertyId ? this.config.getDisplayName(propertyId) : undefined
  }

  // For options where the user types raw property paths directly (e.g. a
  // comma-separated dimensions list) rather than through a `type: 'property'`
  // picker. The path is already in Bases' `type.name` id format, so it can be
  // resolved directly without going through getAsPropertyId first.
  //
  // (bck-cme audit) Genuine library-typing-gap bridge, not an unvalidated
  // cast: BasesPropertyId is a template-literal type with no public
  // constructor from a raw string -- getAsPropertyId only round-trips a
  // config *key* back to its already-stored id, not an arbitrary string like
  // these caller-supplied dimension/metric names. If the user's typed path
  // doesn't match the `prefix.name` format, Obsidian's getDisplayName just
  // does its own string prefix-stripping on it (no throw path -- it's plain
  // string manipulation on a real string), so worst case is a wrong display
  // label, not a crash.
  protected getDisplayNameForPropertyPath(propertyPath: string): string {
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- see comment above; BasesPropertyId has no public constructor from a raw string.
    return this.config.getDisplayName(propertyPath as BasesPropertyId)
  }

  protected getVisualMapTransformerOptions(): VisualMapOptions {
    const visualMapColor = this.getStringOption(BaseChartView.VISUAL_MAP_COLOR_KEY)
      ?.split(',')
      .map(s => s.trim())
      .filter(Boolean)
    const visualMapOrient = this.getLiteralOption(BaseChartView.VISUAL_MAP_ORIENT_KEY, [
      'horizontal',
      'vertical',
    ] as const)
    const visualMapType = this.getLiteralOption(BaseChartView.VISUAL_MAP_TYPE_KEY, [
      'continuous',
      'piecewise',
    ] as const)

    return {
      visualMapMin: this.getNumberOption(BaseChartView.VISUAL_MAP_MIN_KEY),
      visualMapMax: this.getNumberOption(BaseChartView.VISUAL_MAP_MAX_KEY),
      visualMapColor: visualMapColor && visualMapColor.length > 0 ? visualMapColor : undefined,
      visualMapOrient,
      visualMapType,
    }
  }

  protected getCommonTransformerOptions(): BaseTransformerOptions {
    const { theme, isDarkMode } = this.getThemeContext()

    const options: BaseTransformerOptions = {
      title: this.getStringOption(BaseChartView.TITLE_KEY),
      description: this.getStringOption(BaseChartView.DESCRIPTION_KEY),
      legend: this.getBooleanOption(BaseChartView.LEGEND_KEY),
      legendPosition: this.getLiteralOption(BaseChartView.LEGEND_POSITION_KEY, [
        'top',
        'bottom',
        'left',
        'right',
      ] as const),
      legendOrient: this.getLiteralOption(BaseChartView.LEGEND_ORIENT_KEY, [
        'horizontal',
        'vertical',
      ] as const),
      flipAxis: this.getBooleanOption(BaseChartView.FLIP_AXIS_KEY),
      xAxisLabel:
        this.getStringOption(BaseChartView.X_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.X_AXIS_PROP_KEY),
      yAxisLabel:
        this.getStringOption(BaseChartView.Y_AXIS_LABEL_KEY) ??
        this.getPropDisplayName(BaseChartView.Y_AXIS_PROP_KEY),
      xAxisFormat: this.getStringOption(BaseChartView.X_AXIS_FORMAT_KEY),
      yAxisFormat: this.getStringOption(BaseChartView.Y_AXIS_FORMAT_KEY),
      valueFormat: this.getStringOption(BaseChartView.VALUE_FORMAT_KEY),
      xAxisLabelRotate: this.getNumberOption(BaseChartView.X_AXIS_LABEL_ROTATE_KEY),
      isMobile: Platform.isMobile,
      containerWidth: this.getContainerWidth(),
      upColor: this.plugin.settings.upColor,
      downColor: this.plugin.settings.downColor,
      // Tied to getTheme()'s actual resolved theme (not the raw OS-level
      // isDarkMode() signal) so a selected custom theme -- which getTheme()
      // prioritizes over the OS dark-mode fallback -- isn't overridden by an
      // unrelated dark/light mismatch here.
      isDarkMode,
      ...(theme ? { theme } : {}),
    }

    if (this.isFullScreenGeneration) {
      return {
        ...options,
        isMobile: false,
        containerWidth: activeWindow.innerWidth,
      }
    }

    return options
  }

  protected getBasesData(): BasesData | undefined {
    if (!this.data?.data) {
      return undefined
    }
    // BasesEntry is a class (no string index signature), while BasesData accepts
    // any record-like row (both BasesEntry instances at runtime and plain objects
    // in unit tests). Widen to readonly unknown[] and narrow via isRecord so the
    // original BasesEntry references pass through with zero type assertions.
    // Lazy R.pipe + R.take caps memory and transform work on large vaults.
    const entries: readonly unknown[] = this.data.data
    return R.pipe(entries, R.filter(isRecord), R.take(DEFAULT_MAX_CHART_ROWS))
  }

  protected getInteractivityData(): BasesData | undefined {
    return this.getBasesData()
  }

  public openFullScreen(): void {
    if (!this.chartEl || !this.config) {
      return
    }
    const data = this.getBasesData()
    if (!data) {
      return
    }
    this.isFullScreenGeneration = true
    const option = this.resolveChartOption(data)
    this.isFullScreenGeneration = false
    const accessibility = this.getChartAccessibilityText(data, option)

    openChartFullscreenModal(this.app, option, this.getTheme(), accessibility)
  }

  public async copyAsPng(): Promise<boolean> {
    if (!this.chart) {
      new Notice(t('views.common.copy_png_unavailable'))
      return false
    }
    const { theme, isDarkMode } = this.getThemeContext()
    const backgroundColor = resolveExportBackgroundColor(theme, isDarkMode)
    const copied = await copyChartAsPng(this.chart, { backgroundColor })
    new Notice(t(copied ? 'views.common.copy_png_success' : 'views.common.copy_png_error'))
    return copied
  }

  protected renderChart(): void {
    // Guard: Obsidian sets `this.config` after construction but before
    // `onDataUpdated`. Any early caller (e.g. a ResizeObserver) would otherwise
    // crash inside `executeRender` → `getStringOption` → `this.config.get(...)`.
    if (!this.chartEl || !this.config) {
      return
    }
    this.executeRender()
  }

  protected initChart(): echarts.ECharts {
    const theme = this.getTheme()
    const chart = echarts.init(this.chartEl, theme, { locale: getChartLocale() })
    this.appliedTheme = theme
    this.setupInteractivity(chart)
    return chart
  }

  private setupInteractivity(chart: echarts.ECharts): void {
    chart.on('click', (params: unknown) => {
      this.handleChartClick(params)
    })
    chart.on('mouseover', (params: unknown) => {
      this.handleChartHover(params)
    })
    chart.on('contextmenu', (params: unknown) => {
      this.handleChartContextMenu(params)
    })
  }

  protected handleChartClick(params: unknown): void {
    const rawEvent = extractRawMouseEvent(params)
    if (!rawEvent || !isUserEvent(rawEvent)) {
      return
    }
    const mod = Keymap.isModEvent(rawEvent)
    if (!mod) {
      return
    }
    const data = this.getInteractivityData()
    const filePaths = extractTargetFilePaths(params, data)
    if (filePaths.length === 0) {
      return
    }
    if (isMouseEvent(rawEvent)) {
      rawEvent.preventDefault()
    }
    const singlePath = filePaths[0]
    if (filePaths.length === 1 && singlePath !== undefined) {
      void this.app.workspace.openLinkText(singlePath, '', mod)
      return
    }
    const menu = new Menu()
    populateDisambiguationMenu(menu, filePaths, filePath => {
      void this.app.workspace.openLinkText(filePath, '', mod)
    })
    if (isMouseEvent(rawEvent)) {
      menu.showAtMouseEvent(rawEvent)
    }
  }

  protected handleChartHover(params: unknown): void {
    const rawEvent = extractRawMouseEvent(params)
    if (!rawEvent || !isUserEvent(rawEvent) || !Keymap.isModifier(rawEvent, 'Mod')) {
      return
    }
    const data = this.getInteractivityData()
    const filePaths = extractTargetFilePaths(params, data)
    const filePath = filePaths[0]
    // A preview shows one note, so an item with more notes gets no preview.
    if (filePath === undefined || filePaths.length > 1) {
      return
    }
    const targetEl =
      (isMouseEvent(rawEvent) && rawEvent.targetNode?.instanceOf(HTMLElement)
        ? rawEvent.target
        : undefined) ?? this.chartEl
    this.app.workspace.trigger('hover-link', {
      event: rawEvent,
      source: 'bases-chartkit',
      hoverParent: this,
      targetEl,
      linktext: filePath,
      sourcePath: '',
    })
  }

  protected handleChartContextMenu(params: unknown): void {
    const rawEvent = extractRawMouseEvent(params)
    if (!rawEvent || !isUserEvent(rawEvent)) {
      return
    }
    const data = this.getInteractivityData()
    const filePaths = extractTargetFilePaths(params, data)
    if (filePaths.length === 0) {
      return
    }
    if (isMouseEvent(rawEvent)) {
      rawEvent.preventDefault()
    }
    const singlePath = filePaths[0]
    if (filePaths.length === 1 && singlePath !== undefined) {
      const file = resolveSourceNoteFile(this.app, singlePath)
      if (!file) {
        return
      }
      const menu = new Menu()
      this.app.workspace.trigger('file-menu', menu, file, 'bases-chartkit')
      if (isMouseEvent(rawEvent)) {
        menu.showAtMouseEvent(rawEvent)
      }
      return
    }

    const menu = new Menu()
    populateDisambiguationMenu(menu, filePaths, filePath => {
      void this.app.workspace.openLinkText(filePath, '', false)
    })
    const files = R.pipe(
      filePaths,
      R.map(p => resolveSourceNoteFile(this.app, p)),
      R.filter((f): f is NonNullable<typeof f> => f !== null),
    )
    if (files.length > 0) {
      menu.addSeparator()
      this.app.workspace.trigger('files-menu', menu, files, 'bases-chartkit')
    }
    if (isMouseEvent(rawEvent)) {
      menu.showAtMouseEvent(rawEvent)
    }
  }

  private getContainerWidth(): number {
    return this.containerEl ? this.containerEl.clientWidth : 0
  }

  private isContainerHidden(): boolean {
    if (!this.isVisible) {
      return true
    }
    // Only treat an explicit numeric 0 width as hidden; mock elements in unit
    // tests leave `clientWidth` undefined and expect synchronous renders.
    return typeof this.containerEl.clientWidth === 'number' && this.containerEl.clientWidth === 0
  }

  // `resize()` draws the chart again even if the size is the same. A force layout
  // then starts again from the current node positions.
  private resizeChart(chart: echarts.ECharts): void {
    const { clientWidth, clientHeight } = this.chartEl
    if (clientWidth !== chart.getWidth() || clientHeight !== chart.getHeight()) {
      chart.resize()
    }
  }

  private handleContainerResize(): void {
    if (!this.config) {
      return
    }
    if (this.isDirty && !this.isContainerHidden()) {
      this.isDirty = false
      this.renderChart()
      return
    }
    if (!this.chart) {
      return
    }
    const currentWidth = this.getContainerWidth()
    if (!shouldRecalculateLayoutOnResize(this.lastRenderedWidth, currentWidth)) {
      this.resizeChart(this.chart)
      return
    }
    const data = this.getBasesData()
    if (!data) {
      this.resizeChart(this.chart)
      return
    }
    const rawOption = this.resolveChartOption(data)
    if (!rawOption) {
      this.resizeChart(this.chart)
      return
    }
    const option = preserveChartInteractionState(this.chart, rawOption)
    const rendered = this.applyResolvedChartOption(option)
    this.updateTruncationNotice(rendered)
    this.lastRenderedWidth = rendered ? currentWidth : null
    this.updateChartAccessibility(data, rendered ? option : null)
  }

  protected executeRender(): void {
    const data = this.getBasesData()
    const statusMessage = this.getEmptyOrMissingConfigMessage(data)
    const option = statusMessage === null && data ? this.resolveChartOption(data) : null
    const rendered = this.applyResolvedChartOption(option, statusMessage)
    this.updateTruncationNotice(rendered)
    this.lastRenderedWidth = rendered ? this.getContainerWidth() : null
    this.updateChartAccessibility(data, rendered ? option : null)
  }

  private applyChartHeight(): void {
    this.chartEl.style.height =
      this.getStringOption(BaseChartView.HEIGHT_KEY) || this.plugin.settings.defaultHeight
    // A base inside a note has no height of its own, so a percentage gives 0 px.
    if (this.chartEl.clientHeight === 0) {
      this.chartEl.style.height = DEFAULT_CHART_HEIGHT_IN_NOTE
    }
  }

  private updateTruncationNotice(hasChart: boolean): void {
    const totalRows = this.data?.data?.length ?? 0
    if (hasChart && totalRows > DEFAULT_MAX_CHART_ROWS) {
      this.truncationEl.setText(
        t('views.common.rows_truncated', {
          shown: DEFAULT_MAX_CHART_ROWS.toLocaleString('en-US'),
          total: totalRows.toLocaleString('en-US'),
        }),
      )
      this.truncationEl.classList.remove('bases-echarts-hidden')
      return
    }
    this.truncationEl.classList.add('bases-echarts-hidden')
    this.truncationEl.setText('')
  }

  protected getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [BaseChartView.X_AXIS_PROP_KEY]: t('views.common.x_axis_prop'),
      [BaseChartView.Y_AXIS_PROP_KEY]: t('views.common.y_axis_prop'),
    }
  }

  protected getEmptyOrMissingConfigMessage(data: BasesData | undefined): string | null {
    const missing = Object.entries(this.getRequiredChartOptions())
      .filter(([key]) => !this.getStringOption(key)?.trim())
      .map(([, label]) => label)
    if (missing.length > 0) {
      return t('views.common.missing_config_prompt', { options: missing.join(', ') })
    }
    return data?.length ? null : t('views.common.empty_data_prompt')
  }

  protected getChartDisplayName(): string {
    return t('views.common.chart_name_default')
  }

  protected getChartAccessibilityText(
    _data: BasesData | undefined,
    option: EChartsOption | null,
  ): ChartAccessibilityText {
    return buildDefaultChartAccessibilityText({
      title: this.getStringOption(BaseChartView.TITLE_KEY),
      description: this.getStringOption(BaseChartView.DESCRIPTION_KEY),
      option,
      fallbackName: this.getChartDisplayName(),
    })
  }

  private updateChartAccessibility(
    data: BasesData | undefined,
    option: EChartsOption | null,
  ): void {
    applyChartAccessibility(
      this.chartEl,
      this.summaryEl,
      this.getChartAccessibilityText(data, option),
    )
  }

  protected ensureChart(): echarts.ECharts {
    // Bases keeps the same view when a user selects a different theme, or opens
    // another view of the same type. ECharts reads the theme only at the start.
    if (this.chart && this.appliedTheme === this.getTheme()) {
      this.chart.resize()
      return this.chart
    }
    this.chart?.dispose()
    this.chart = this.initChart()
    return this.chart
  }

  protected resolveChartOption(data: BasesData): EChartsOption | null {
    const rawOption = this.getChartOption(data)
    return this.applyOptionOverride(rawOption)
  }

  protected applyResolvedChartOption(
    option: EChartsOption | null,
    statusMessage: string | null = null,
  ): boolean {
    if (option) {
      this.clearStatus()
      this.applyChartHeight()
      try {
        this.ensureChart().setOption(respectMotionPreference(option, this.chartEl), true)
        return true
      } catch (error: unknown) {
        this.showStatusError(
          t('views.echarts.error_render', {
            error: formatEChartsErrorMessage(error, t('views.echarts.error_unknown')),
          }),
        )
        return false
      }
    }
    this.chart?.clear()
    if (statusMessage !== null) {
      this.showStatusPrompt(statusMessage)
      return false
    }
    this.clearStatus()
    return false
  }

  protected clearStatus(): void {
    this.statusEl.classList.add('bases-echarts-hidden')
    this.statusEl.classList.remove('bases-echarts-error')
    this.statusEl.classList.add('bases-echarts-prompt')
    this.statusEl.setText('')
    this.chartEl.classList.remove('bases-echarts-hidden')
  }

  protected showStatusPrompt(message: string): void {
    this.chartEl.classList.add('bases-echarts-hidden')
    this.statusEl.classList.remove('bases-echarts-hidden', 'bases-echarts-error')
    this.statusEl.classList.add('bases-echarts-prompt')
    this.statusEl.setText(message)
  }

  protected showStatusError(message: string): void {
    this.chart?.dispose()
    this.chart = null
    this.updateTruncationNotice(false)
    this.chartEl.classList.add('bases-echarts-hidden')
    this.statusEl.classList.remove('bases-echarts-hidden', 'bases-echarts-prompt')
    this.statusEl.classList.add('bases-echarts-error')
    this.statusEl.setText(message)
  }

  private applyOptionOverride(option: EChartsOption | null): EChartsOption | null {
    const result = applyOptionOverride(option, this.config.get(BaseChartView.ECHARTS_OPTION_KEY))
    this.notifyOptionOverrideError(result.error)
    return result.option
  }

  private notifyOptionOverrideError(error: OptionOverrideError | null): void {
    if (!error) {
      this.lastOptionOverrideErrorMessage = null
      return
    }
    const message =
      error.kind === 'invalid_json'
        ? t('views.common.echarts_option_invalid_json', { error: error.message })
        : t('views.common.echarts_option_non_object')
    if (this.lastOptionOverrideErrorMessage !== message) {
      new Notice(message)
      this.lastOptionOverrideErrorMessage = message
    }
  }

  protected abstract getChartOption(data: BasesData): EChartsOption | null

  private readonly updateChartTheme = (): void => {
    this.chart && (this.chart.dispose(), (this.chart = this.initChart()), this.renderChart())
  }

  private resolveRegisteredThemeName(name: string | undefined): string | undefined {
    if (!name) {
      return undefined
    }
    const match = this.plugin.settings.customThemes?.find(
      ct => ct.name.toLowerCase() === name.toLowerCase(),
    )
    // A deleted theme must not select the ECharts default colors, which do not
    // agree with the Obsidian theme.
    return match?.name ?? BUILT_IN_THEME_NAMES.find(builtIn => builtIn === name.toLowerCase())
  }

  private getThemeContext(): ResolvedThemeContext {
    const context = resolveThemeContext(
      this.containerEl,
      this.resolveRegisteredThemeName(this.getStringOption(BaseChartView.THEME_KEY)),
      this.resolveRegisteredThemeName(this.plugin.settings.selectedTheme),
    )
    if (context.autoTheme) {
      echarts.registerTheme(OBSIDIAN_AUTO_THEME_NAME, context.autoTheme)
    }
    return context
  }

  private getTheme(): string | undefined {
    return this.getThemeContext().theme
  }

  static getHostViewOptions(plugin?: BarePlugin): BasesOptions[] {
    const themeOptions: Record<string, string> = {
      default: t('views.common.theme_default'),
    }

    if (plugin) {
      plugin.settings.customThemes.forEach(t => {
        themeOptions[t.name] = t.name
      })
    }

    return [
      {
        displayName: t('views.common.theme'),
        type: 'dropdown',
        key: BaseChartView.THEME_KEY,
        options: themeOptions,
      },
      {
        displayName: t('views.common.height'),
        type: 'text',
        key: BaseChartView.HEIGHT_KEY,
        placeholder: t('views.common.height_placeholder'),
      },
    ]
  }

  /** The options of a chart that has the common x, y, and series properties. */
  static getCommonViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.common.x_axis_prop'),
        type: 'property',
        key: BaseChartView.X_AXIS_PROP_KEY,
        placeholder: t('views.common.x_axis_prop_placeholder'),
      },
      {
        displayName: t('views.common.y_axis_prop'),
        type: 'property',
        key: BaseChartView.Y_AXIS_PROP_KEY,
        placeholder: t('views.common.y_axis_prop_placeholder'),
      },
      {
        displayName: t('views.common.series_prop'),
        type: 'property',
        key: BaseChartView.SERIES_PROP_KEY,
        placeholder: t('views.common.series_prop_placeholder'),
      },
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getStyleViewOptions(),
    ]
  }

  /** The common options without the data properties and the legend. */
  static getStyleViewOptions(plugin?: BarePlugin): BasesOptions[] {
    return [
      ...BaseChartView.getHostViewOptions(plugin),
      {
        displayName: t('views.common.value_format'),
        type: 'text',
        key: BaseChartView.VALUE_FORMAT_KEY,
        placeholder: t('views.common.value_format_placeholder'),
      },
      ...BaseChartView.getTextViewOptions(),
    ]
  }

  static getLegendViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.common.show_legend'),
        type: 'toggle',
        key: BaseChartView.LEGEND_KEY,
      },
      {
        displayName: t('views.common.legend_position'),
        type: 'dropdown',
        key: BaseChartView.LEGEND_POSITION_KEY,
        options: {
          top: t('views.common.legend_position_options.top'),
          bottom: t('views.common.legend_position_options.bottom'),
          left: t('views.common.legend_position_options.left'),
          right: t('views.common.legend_position_options.right'),
        },
      },
      {
        displayName: t('views.common.legend_orient'),
        type: 'dropdown',
        key: BaseChartView.LEGEND_ORIENT_KEY,
        options: {
          horizontal: t('views.common.legend_orient_options.horizontal'),
          vertical: t('views.common.legend_orient_options.vertical'),
        },
      },
    ]
  }

  /** The title, description, and ECharts override, which each preset chart has. */
  static getTextViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.common.title'),
        type: 'text',
        key: BaseChartView.TITLE_KEY,
        placeholder: t('views.common.title_placeholder'),
      },
      {
        displayName: t('views.common.description'),
        type: 'text',
        key: BaseChartView.DESCRIPTION_KEY,
        placeholder: t('views.common.description_placeholder'),
      },
      {
        displayName: t('views.common.echarts_option'),
        type: 'text',
        key: BaseChartView.ECHARTS_OPTION_KEY,
        placeholder: t('views.common.echarts_option_placeholder'),
      },
    ]
  }

  static getAxisViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.axis.x_label'),
        type: 'text',
        key: BaseChartView.X_AXIS_LABEL_KEY,
        placeholder: t('views.axis.x_label_placeholder'),
      },
      {
        displayName: t('views.axis.y_label'),
        type: 'text',
        key: BaseChartView.Y_AXIS_LABEL_KEY,
        placeholder: t('views.axis.y_label_placeholder'),
      },
      {
        displayName: t('views.axis.x_format'),
        type: 'text',
        key: BaseChartView.X_AXIS_FORMAT_KEY,
        placeholder: t('views.axis.x_format_placeholder'),
      },
      {
        displayName: t('views.axis.y_format'),
        type: 'text',
        key: BaseChartView.Y_AXIS_FORMAT_KEY,
        placeholder: t('views.axis.y_format_placeholder'),
      },
      {
        displayName: t('views.axis.x_rotate'),
        type: 'text',
        key: BaseChartView.X_AXIS_LABEL_ROTATE_KEY,
        placeholder: t('views.axis.x_rotate_placeholder'),
      },
      {
        displayName: t('views.axis.flip'),
        type: 'toggle',
        key: BaseChartView.FLIP_AXIS_KEY,
      },
    ]
  }

  static getVisualMapViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.visual_map.min'),
        type: 'text',
        key: BaseChartView.VISUAL_MAP_MIN_KEY,
        placeholder: t('views.visual_map.min_placeholder'),
      },
      {
        displayName: t('views.visual_map.max'),
        type: 'text',
        key: BaseChartView.VISUAL_MAP_MAX_KEY,
        placeholder: t('views.visual_map.max_placeholder'),
      },
      {
        displayName: t('views.visual_map.colors'),
        type: 'text',
        key: BaseChartView.VISUAL_MAP_COLOR_KEY,
        placeholder: t('views.visual_map.colors_placeholder'),
      },
      {
        displayName: t('views.visual_map.orient'),
        type: 'dropdown',
        key: BaseChartView.VISUAL_MAP_ORIENT_KEY,
        options: {
          horizontal: t('views.visual_map.orient_options.horizontal'),
          vertical: t('views.visual_map.orient_options.vertical'),
        },
      },
      {
        displayName: t('views.visual_map.type'),
        type: 'dropdown',
        key: BaseChartView.VISUAL_MAP_TYPE_KEY,
        options: {
          continuous: t('views.visual_map.type_options.continuous'),
          piecewise: t('views.visual_map.type_options.piecewise'),
        },
      },
    ]
  }
}
