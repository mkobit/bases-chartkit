import type { DataAdapter } from 'obsidian'
import type { EChartsOption } from 'echarts'
import type * as echarts from 'echarts'
import * as R from 'remeda'
import { z } from 'zod'
import { acquireMap, isMapRegistered } from '../charts/map-registry'
import { isRecord } from '../charts/transformers/bases-values'
import { jsonParsed } from '../json-parsing'
import { t } from '../lang/text'

type MapSource = Parameters<typeof echarts.registerMap>[1]
type MapFileAdapter = Pick<DataAdapter, 'exists' | 'stat' | 'read'>

const geoJsonSchema = jsonParsed(z.object({}).loose())
const MAP_FILE_PATTERN = /\.(?:json|geojson|svg)$/i
const SVG_PATTERN = /\.svg$/i

export const MAX_MAP_FILE_BYTES = 10 * 1024 * 1024

function toMapSource(mapFile: string, content: string): MapSource {
  return SVG_PATTERN.test(mapFile)
    ? { svg: content }
    : { geoJSON: toGeoJson(content), specialAreas: {} }
}

// ECharts reads the text itself, but it gives no clear message for incorrect JSON.
function toGeoJson(content: string): string {
  void geoJsonSchema.parse(content)
  return content
}

/**
 * Registers a GeoJSON or SVG file from the vault as an ECharts map. The name of
 * the map is the path of the file. A map that is already registered is not read
 * again.
 */
export function loadMapFile(adapter: MapFileAdapter, mapFile: string): Promise<void> {
  return acquireMap(mapFile, async () => {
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
    return toMapSource(mapFile, content)
  })
}

/** Finds the map files in the `geo` and `series` parts of an option that ECharts does not have yet. */
export function findMissingMapFiles(option: Readonly<EChartsOption>): readonly string[] {
  return R.pipe(
    [option.geo, option.series].flat(),
    R.map((component: unknown) => (isRecord(component) ? component['map'] : undefined)),
    R.filter(R.isString),
    R.filter(map => MAP_FILE_PATTERN.test(map) && !isMapRegistered(map)),
    R.unique(),
  )
}
