import type { BasesOptions } from 'obsidian'
import { Notice } from 'obsidian'
import { BaseChartView } from './base-chart-view'
import type * as echarts from 'echarts'
import { transformDataToChartOption } from '../charts/transformer'
import { acquireMap } from '../charts/map-registry'
import type { EChartsOption } from 'echarts'
import type { BasesData } from '../charts/transformers/base'
import { z } from 'zod'
import { jsonParsed } from '../json-parsing'
import { t } from '../lang/text'

const geoJsonSchema = jsonParsed(z.object({}).loose())

export const MAX_MAP_FILE_BYTES = 10 * 1024 * 1024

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

    // Load map asynchronously. acquireMap only reads/parses the vault file
    // when `mapFile` isn't already registered globally (e.g. by another open
    // map-chart view, or this view's own earlier session) -- switching back
    // to a previously-seen map skips straight to reuse instead of forcing a
    // redundant vault read + re-registration.
    void (async () => {
      try {
        await acquireMap(mapFile, async () => {
          const adapter = this.plugin.app.vault.adapter
          if (!(await adapter.exists(mapFile))) {
            throw new Error(t('views.map.file_not_found', { file: mapFile }))
          }
          const maxMb = String(MAX_MAP_FILE_BYTES / (1024 * 1024))
          const stat = await adapter.stat(mapFile)
          if (stat && stat.size > MAX_MAP_FILE_BYTES) {
            throw new Error(t('views.map.file_too_large', { file: mapFile, maxMb }))
          }
          const content = await adapter.read(mapFile)
          if (content.length > MAX_MAP_FILE_BYTES) {
            throw new Error(t('views.map.file_too_large', { file: mapFile, maxMb }))
          }
          const geoJson = geoJsonSchema.parse(content)
          // eslint-disable-next-line no-restricted-syntax, @typescript-eslint/consistent-type-assertions -- zod parse yields a generic GeoJSON object; ECharts' registerMap parameter type is an unexported internal shape that overlaps.
          return geoJson as unknown as Parameters<typeof echarts.registerMap>[1]
        })

        if (this.isUnloaded || this.getStringOption(MapChartView.MAP_FILE_KEY) !== mapFile) {
          return
        }

        this.registeredMapName = mapFile
        this.executeRender()
      } catch (e) {
        if (!this.isUnloaded && this.getStringOption(MapChartView.MAP_FILE_KEY) === mapFile) {
          const message = t('views.map.load_error', {
            error: e instanceof Error ? e.message : String(e),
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
      ...BaseChartView.getCommonViewOptions().filter(o => {
        const key = o.key
        return (
          key !== BaseChartView.X_AXIS_PROP_KEY &&
          key !== BaseChartView.Y_AXIS_PROP_KEY &&
          key !== BaseChartView.SERIES_PROP_KEY
        )
      }),
      ...BaseChartView.getVisualMapViewOptions(),
    ]
  }
}
