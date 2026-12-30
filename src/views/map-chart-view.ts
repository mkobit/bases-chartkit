import type { BasesOptions } from 'obsidian'
import { Notice } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import { transformDataToChartOption } from '../charts/transformer'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { t } from '../lang/text'
import { formatErrorMessage } from './error-message'
import { loadMapFile } from './map-files'

export class MapChartView extends BaseChartView {
  protected override getRequiredChartOptions(): Readonly<Record<string, string>> {
    return {
      [MapChartView.MAP_FILE_KEY]: t('views.map.map_file'),
    }
  }

  readonly type = 'map-chart'
  private registeredMapName: string | null = null
  private isUnloaded = false

  public static readonly MAP_FILE_KEY = 'mapFile'
  public static readonly REGION_PROP_KEY = 'regionProp'

  override onload(): void {
    this.isUnloaded = false
    super.onload()
  }

  override onunload(): void {
    this.isUnloaded = true
    super.onunload()
  }

  protected override renderChart(): void {
    const mapFile = this.getStringOption(MapChartView.MAP_FILE_KEY)

    if (!mapFile?.trim()) {
      this.executeRender()
      return
    }

    if (this.registeredMapName === mapFile) {
      this.executeRender()
      return
    }

    void (async () => {
      try {
        await loadMapFile(this.plugin.app.vault.adapter, mapFile)

        if (this.isUnloaded || this.getStringOption(MapChartView.MAP_FILE_KEY) !== mapFile) {
          return
        }

        this.registeredMapName = mapFile
        this.executeRender()
      } catch (e) {
        if (!this.isUnloaded && this.getStringOption(MapChartView.MAP_FILE_KEY) === mapFile) {
          const message = t('views.map.load_error', {
            error: formatErrorMessage(e, t('views.echarts.error_unknown')),
          })
          this.showStatusError(message)
          new Notice(message)
        }
      }
    })()
  }

  protected getChartOption(data: BasesData): EChartsOption | null {
    const mapFile = this.getStringOption(MapChartView.MAP_FILE_KEY)
    const regionProp = this.getStringOption(MapChartView.REGION_PROP_KEY)
    // Used both as the required yProp-slot positional arg below and as the
    // options.valueProp field -- '' is a safe default for the positional
    // slot (getNestedValue('') just resolves to undefined per-row, same as
    // any other absent/invalid property path already tolerated here).
    const valueProp = this.getStringOption(BaseChartView.VALUE_PROP_KEY) ?? ''

    if (!mapFile || this.registeredMapName !== mapFile) {
      // Map not loaded yet; renderChart loads it asynchronously, then re-renders.
      return null
    }

    return transformDataToChartOption(
      data,
      'Map Chart', // placeholder xProp; maps have no x axis
      valueProp,
      'map',
      {
        ...this.getCommonTransformerOptions(),
        mapName: mapFile,
        regionProp: regionProp,
        valueProp: valueProp,
        ...this.getVisualMapTransformerOptions(),
      },
    )
  }

  static getViewOptions(): BasesOptions[] {
    return [
      {
        displayName: t('views.map.map_file'),
        type: 'text',
        key: MapChartView.MAP_FILE_KEY,
        placeholder: t('views.map.map_file_placeholder'),
      },
      {
        displayName: t('views.map.region_prop'),
        type: 'property',
        key: MapChartView.REGION_PROP_KEY,
        placeholder: t('views.map.region_placeholder'),
      },
      {
        displayName: t('views.map.value_prop'),
        type: 'property',
        key: BaseChartView.VALUE_PROP_KEY,
        placeholder: t('views.map.value_placeholder'),
      },
      ...BaseChartView.getLegendViewOptions(),
      ...BaseChartView.getStyleViewOptions(),
      ...BaseChartView.getVisualMapViewOptions(),
    ]
  }
}
