import { parseYaml } from 'obsidian'
import type { BasesOptions, BasesPropertyId, QueryController } from 'obsidian'
import type { EChartsOption } from 'echarts'
import * as R from 'remeda'
import type BarePlugin from '../main'
import type { BasesData } from '../charts/transformers/base'
import { isRecord } from '../charts/transformers/bases-values'
import {
  injectBasesDataset,
  serializeBasesDataset,
  type BasesDatasetEntryLike,
} from '../charts/dataset'
import { t } from '../lang/text'
import { BaseChartView } from './base-chart-view'
import { formatErrorMessage } from './error-message'
import { findMissingMapFiles, loadMapFile } from './map-files'

export type EChartsViewState =
  | { readonly kind: 'empty' }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'ready' }

export interface ResolveEChartsOptionResult {
  readonly state: EChartsViewState
  readonly option: EChartsOption | null
}

function isEmptyYamlOption(raw: string): boolean {
  return raw.split('\n').every(line => {
    const trimmed = line.trim()
    return trimmed.length === 0 || trimmed.startsWith('#')
  })
}

export function mergeOrderedProperties(
  visibleProperties: readonly BasesPropertyId[],
  allProperties: readonly BasesPropertyId[],
): readonly BasesPropertyId[] {
  return R.unique([...visibleProperties, ...allProperties])
}

function parseRawOption(
  rawOption: string,
  parseYamlFn: (yaml: string) => unknown,
): { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly error: string } {
  try {
    return { ok: true, value: parseYamlFn(rawOption) }
  } catch (err: unknown) {
    return {
      ok: false,
      error: t('views.echarts.error_yaml_parse', {
        error: formatErrorMessage(err, t('views.echarts.error_unknown')),
      }),
    }
  }
}

/**
 * Parses a YAML string or plain object `echartsOption`, serializes the Bases dataset,
 * and injects it at the `id: 'bases'` slot.
 */
export function resolveEChartsOptionState(
  rawOption: unknown,
  entries: readonly BasesDatasetEntryLike[],
  properties: readonly BasesPropertyId[],
  parseYamlFn: (yaml: string) => unknown = parseYaml,
): ResolveEChartsOptionResult {
  if (rawOption === undefined || rawOption === null) {
    return { state: { kind: 'empty' }, option: null }
  }

  if (typeof rawOption === 'string' && isEmptyYamlOption(rawOption)) {
    return { state: { kind: 'empty' }, option: null }
  }

  const parsedResult =
    typeof rawOption === 'string'
      ? parseRawOption(rawOption, parseYamlFn)
      : { ok: true as const, value: rawOption }

  if (!parsedResult.ok) {
    return {
      state: { kind: 'error', message: parsedResult.error },
      option: null,
    }
  }

  const parsedValue = parsedResult.value

  if (!isRecord(parsedValue) || Array.isArray(parsedValue)) {
    return {
      state: {
        kind: 'error',
        message: t('views.echarts.error_invalid_root'),
      },
      option: null,
    }
  }

  const basesDataset = serializeBasesDataset(entries, properties)
  const injected = injectBasesDataset(parsedValue, basesDataset)
  if (!injected.ok) {
    return {
      state: {
        kind: 'error',
        message: t('views.echarts.error_dataset', { error: injected.error }),
      },
      option: null,
    }
  }

  return { state: { kind: 'ready' }, option: injected.option }
}

export class EChartsView extends BaseChartView {
  readonly type = 'echarts'
  private viewState: EChartsViewState = { kind: 'empty' }
  private isUnloaded = false
  private renderCount = 0

  constructor(
    controller: Readonly<QueryController>,
    scrollEl: Readonly<HTMLElement>,
    plugin: Readonly<BarePlugin>,
  ) {
    super(controller, scrollEl, plugin)
  }

  override onload(): void {
    this.isUnloaded = false
    super.onload()
  }

  override onunload(): void {
    this.isUnloaded = true
    super.onunload()
  }

  protected override renderChart(): void {
    this.renderCount += 1
    const { option } = resolveEChartsOptionState(this.getRawOption(), [], [])
    const mapFiles = option ? findMissingMapFiles(option) : []
    if (mapFiles.length === 0) {
      super.renderChart()
      return
    }
    void this.renderWithMaps(mapFiles)
  }

  private getRawOption(): unknown {
    return this.config?.get(BaseChartView.ECHARTS_OPTION_KEY)
  }

  /** ECharts cannot draw a map before it is registered, so the first drawing waits for the files. */
  private async renderWithMaps(mapFiles: readonly string[]): Promise<void> {
    const renderCount = this.renderCount
    const isCurrent = (): boolean => !this.isUnloaded && this.renderCount === renderCount
    try {
      const { adapter } = this.plugin.app.vault
      await Promise.all(mapFiles.map(mapFile => loadMapFile(adapter, mapFile)))
      if (isCurrent()) {
        super.renderChart()
      }
    } catch (error: unknown) {
      if (isCurrent()) {
        this.showStatusError(
          t('views.map.load_error', {
            error: formatErrorMessage(error, t('views.echarts.error_unknown')),
          }),
        )
      }
    }
  }

  protected override getInteractivityData(): BasesData | undefined {
    return undefined
  }

  protected getChartOption(_data: BasesData): EChartsOption | null {
    return null
  }

  protected override resolveChartOption(_data: BasesData): EChartsOption | null {
    if (!this.data) {
      this.viewState = { kind: 'empty' }
      return null
    }

    const properties = mergeOrderedProperties(this.data.properties ?? [], this.allProperties ?? [])
    const result = resolveEChartsOptionState(this.getRawOption(), this.data.data ?? [], properties)
    this.viewState = result.state
    return result.option
  }

  protected override getEmptyOrMissingConfigMessage(_data: BasesData | undefined): null {
    return null
  }

  protected override applyResolvedChartOption(option: EChartsOption | null): boolean {
    if (option) {
      return super.applyResolvedChartOption(option)
    }

    if (this.viewState.kind === 'error') {
      this.showStatusError(this.viewState.message)
      return false
    }

    this.chart?.dispose()
    this.chart = null
    this.showStatusPrompt(t('views.echarts.empty_option_prompt'))
    return false
  }

  static getViewOptions(plugin?: BarePlugin): BasesOptions[] {
    return [
      {
        displayName: t('views.echarts.option_label'),
        type: 'text',
        key: BaseChartView.ECHARTS_OPTION_KEY,
        placeholder: t('views.echarts.option_placeholder'),
      },
      ...BaseChartView.getHostViewOptions(plugin),
    ]
  }
}
