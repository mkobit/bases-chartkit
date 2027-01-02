import type { EChartsOption, MapSeriesOption, VisualMapComponentOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getNestedValue, isRecord, minMax, safeToString } from './bases-values'
import { formatValue } from './formatters'
import { getItemNotes, type ItemNotes } from './item-notes'
import { getLegendEntry } from './legend'
import { getTitleOption } from './title'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import {
  formatCompactVisualMapLabel,
  formatPiecewiseVisualMapLabel,
  getVisualMapVerticalPosition,
} from './visual-map'
import * as R from 'remeda'

export interface MapVisualMapPiece {
  readonly min?: number
  readonly max?: number
  readonly value?: number
  readonly label?: string
  readonly color?: string
}

export interface MapTransformerOptions extends BaseTransformerOptions {
  readonly mapName: string
  readonly regionProp?: string // Property matching map region names (e.g. "Country")
  readonly valueProp?: string // Value property (e.g. "GDP")
  readonly visualMapSplitNumber?: number
  readonly visualMapPieces?: readonly MapVisualMapPiece[]
  readonly showLabel?: boolean
  readonly roam?: boolean | 'scale' | 'move'
  readonly theme?: string
}

export interface MapTooltipParam {
  readonly name: string
  readonly value?: unknown
}

export function formatMapTooltip(param: MapTooltipParam, valueFormat: string): string {
  const rawValue =
    isRecord(param.value) && 'value' in param.value ? param.value['value'] : param.value
  return rawValue !== undefined && rawValue !== null && !Number.isNaN(Number(rawValue))
    ? `${escapeTooltipText(param.name)} : ${escapeTooltipText(formatValue(rawValue, valueFormat))}`
    : escapeTooltipText(param.name)
}

interface MapRegionValue extends ItemNotes {
  readonly name: string
  readonly value: number
}

export function createMapChartOption(
  data: BasesData,
  mapName: string,
  options?: MapTransformerOptions,
): EChartsOption {
  const regionProp = options?.regionProp
  const valueProp = options?.valueProp

  const mapData: ReadonlyArray<MapRegionValue> = R.pipe(
    data,
    R.map((item): MapRegionValue => {
      const nameRaw = regionProp ? getNestedValue(item, regionProp) : undefined
      const valRaw = valueProp ? getNestedValue(item, valueProp) : undefined

      const valNum = valRaw ? Number(valRaw) : 0
      return {
        name: nameRaw ? safeToString(nameRaw) : '',
        value: Number.isNaN(valNum) ? 0 : valNum,
        ...getItemNotes([item]),
      }
    }),
    R.filter(item => item.name !== ''),
  )

  const values: readonly number[] = R.map(mapData, d => d.value)
  const valueRange = minMax(values)
  const dataMin = valueRange?.min ?? 0
  const dataMax = valueRange?.max ?? 100

  const isVertical = options?.visualMapOrient === 'vertical'
  const isPiecewise = options?.visualMapType === 'piecewise'
  const inRangeColor: Readonly<{ readonly color: readonly string[] }> | undefined =
    options?.visualMapColor && options.visualMapColor.length > 0
      ? { color: [...options.visualMapColor] }
      : undefined

  const valueFormat = options?.valueFormat
  const verticalPosition = getVisualMapVerticalPosition(
    options?.visualMapTop ?? (isVertical ? 'center' : undefined),
    '5%',
  )

  const visualMapOption: VisualMapComponentOption = isPiecewise
    ? {
        type: 'piecewise',
        min: options?.visualMapMin ?? dataMin,
        max: options?.visualMapMax ?? dataMax,
        orient: options?.visualMapOrient ?? 'horizontal',
        left: options?.visualMapLeft ?? (isVertical ? 'left' : 'center'),
        ...verticalPosition,
        // Omit `text: ['High', 'Low']` on piecewise visualMaps because ECharts
        // treats `endsText` as suppressing `showLabel` and hides piece ranges.
        formatter: (value: unknown, value2?: unknown) =>
          formatPiecewiseVisualMapLabel(value, value2, valueFormat),
        ...(inRangeColor ? { inRange: { color: [...inRangeColor.color] } } : {}),
        ...(options?.visualMapSplitNumber !== undefined
          ? { splitNumber: options.visualMapSplitNumber }
          : {}),
        ...(options?.visualMapPieces !== undefined
          ? { pieces: options.visualMapPieces.map(piece => ({ ...piece })) }
          : {}),
      }
    : {
        type: 'continuous',
        min: options?.visualMapMin ?? dataMin,
        max: options?.visualMapMax ?? dataMax,
        calculable: true,
        orient: options?.visualMapOrient ?? 'horizontal',
        left: options?.visualMapLeft ?? (isVertical ? 'left' : 'center'),
        ...verticalPosition,
        text: ['High', 'Low'],
        formatter: formatCompactVisualMapLabel,
        ...(inRangeColor ? { inRange: { color: [...inRangeColor.color] } } : {}),
      }

  const hasTitle = Boolean(options?.title || options?.xAxisLabel)
  const hasSubtitle = Boolean(options?.description)
  const isBottomVisualMap = !isVertical && options?.visualMapTop === undefined
  const mapTop = hasSubtitle ? 56 : hasTitle ? 36 : undefined
  const mapBottom = isBottomVisualMap ? 56 : undefined

  const seriesItem: MapSeriesOption = {
    type: 'map',
    map: mapName,
    roam: options?.roam ?? true,
    ...(mapTop !== undefined ? { top: mapTop } : {}),
    ...(mapBottom !== undefined ? { bottom: mapBottom } : {}),
    data: [...mapData],
    label: {
      show: options?.showLabel ?? false,
      fontSize: 10,
      overflow: 'truncate',
    },
    labelLayout: {
      hideOverlap: true,
    },
    emphasis: {
      label: {
        show: true,
      },
    },
  }

  const mapOptions =
    options?.xAxisLabel && !options.title ? { ...options, title: options.xAxisLabel } : options

  const titleOpt = getTitleOption(mapOptions)

  const opt: EChartsOption = {
    ...(titleOpt ? { title: titleOpt } : {}),
    tooltip: {
      trigger: 'item',
      showDelay: 0,
      transitionDuration: 0.2,
      ...(valueFormat !== undefined
        ? {
            formatter: asTooltipFormatter((param: MapTooltipParam) =>
              formatMapTooltip(param, valueFormat),
            ),
          }
        : {}),
    },
    visualMap: visualMapOption,
    series: [seriesItem],
    ...getLegendEntry(mapOptions),
    ...(options?.theme ? { theme: options.theme } : {}),
  }

  return opt
}
