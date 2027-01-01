import type {
  EChartsOption,
  HeatmapSeriesOption,
  DatasetComponentOption,
  VisualMapComponentOption,
} from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { isSmallChart } from '../compact-layout'
import { getAxisLabelOverlapOptions } from './axis-labels'
import { extractRowMetadata, getNestedValue, isRecord, minMax, safeToString } from './bases-values'
import { getLegendEntry } from './legend'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { formatValue, getValueFormatter } from './formatters'
import { formatCompactVisualMapLabel, getVisualMapVerticalPosition } from './visual-map'
import { DEFAULT_SEQUENTIAL_COLOR_GRADIENT } from './palette'
import { COLOR_TOKENS, STYLE_TOKENS } from './tokens'
import * as R from 'remeda'

export interface HeatmapTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
  readonly valueLabel?: string
}

export type HeatmapDataPoint = Readonly<{
  x: string
  y: string
  value: number
  rowIndex: number
  filePath?: string
}>

type HeatmapCell = HeatmapDataPoint

function isHeatmapCell(val: unknown): val is HeatmapCell {
  return isRecord(val) && 'x' in val && 'y' in val && 'value' in val
}

export interface HeatmapTooltipParam {
  readonly marker?: string
  // See scatter.ts's identical comment: ECharts' CallbackDataParams.value for
  // an object-row dataset source is the WHOLE raw row, not a single scalar --
  // and (also as in scatter.ts) that object-row shape means the default
  // formatter-less tooltip can never label multi-dim values via `dimensions`/
  // `displayName` here either, so a custom formatter is required.
  readonly value: unknown
}

// See scatter.ts's identical comment for why this is required at all.
function formatTooltip(
  param: HeatmapTooltipParam,
  xLabel: string,
  yLabel: string,
  valueLabel: string,
  formatNumber: (value: number) => string,
): string {
  const row = isHeatmapCell(param.value) ? param.value : null
  if (!row) {
    return ''
  }
  const marker = param.marker ?? ''
  return `${marker}${escapeTooltipText(xLabel)}: ${escapeTooltipText(row.x)}<br/>${escapeTooltipText(yLabel)}: ${escapeTooltipText(row.y)}<br/>${escapeTooltipText(valueLabel)}: ${escapeTooltipText(formatNumber(row.value))}`
}

/** The space for a value of about three digits. */
const MIN_LABELED_CELL_WIDTH_PX = 30

export function createHeatmapChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  options?: HeatmapTransformerOptions,
): EChartsOption {
  const valueProp = options?.valueProp
  const xAxisLabel = options?.xAxisLabel ?? xProp
  const yAxisLabel = options?.yAxisLabel ?? yProp

  const isMobile = options?.isMobile ?? false
  const containerWidth = options?.containerWidth ?? 1000
  const isCompact = isMobile || containerWidth < 600

  const normalizedData: ReadonlyArray<HeatmapCell> = R.map(data, (item, index): HeatmapCell => {
    const xValRaw = getNestedValue(item, xProp)
    const yValRaw = getNestedValue(item, yProp)
    const valNum = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
    const meta = extractRowMetadata(item, index)

    return {
      x: xValRaw === undefined || xValRaw === null ? 'Unknown' : safeToString(xValRaw),
      y: yValRaw === undefined || yValRaw === null ? 'Unknown' : safeToString(yValRaw),
      value: Number.isNaN(valNum) ? 0 : valNum,
      rowIndex: meta.rowIndex,
      ...(meta.filePath !== undefined ? { filePath: meta.filePath } : {}),
    }
  })

  const xAxisData: readonly string[] = R.pipe(
    normalizedData,
    R.map(d => d.x),
    R.unique(),
  )
  const yAxisData: readonly string[] = R.pipe(
    normalizedData,
    R.map(d => d.y),
    R.unique(),
  )

  // The values in adjacent cells are on top of each other when the cells are narrow. The color and the tooltip still show them.
  const hasNarrowCells =
    isSmallChart(options) && containerWidth / xAxisData.length < MIN_LABELED_CELL_WIDTH_PX

  // A time-of-day heatmap can carry 24 hourly x categories; at 0deg every
  // label collides. Thin/rotate them with the same shared helper the cartesian
  // charts use (flipAxis:false -- heatmap has no axis-swap mode), honoring an
  // explicit xAxisLabelRotate override when the user set one.
  const { interval: xAxisInterval, rotate: xAxisRotate } = getAxisLabelOverlapOptions(
    xAxisData.length,
    isCompact,
    options?.xAxisLabelRotate ?? 0,
    false,
  )

  const values: readonly number[] = R.map(normalizedData, d => d.value)

  const valueRange = minMax(values)
  const dataMin = valueRange?.min ?? 0
  const dataMax = valueRange?.max ?? 10

  const finalMinVal = options?.visualMapMin !== undefined ? options.visualMapMin : dataMin
  const finalMaxVal = options?.visualMapMax !== undefined ? options.visualMapMax : dataMax

  const dataset: DatasetComponentOption = {
    dimensions: ['x', 'y', 'value'],
    source: normalizedData,
  }

  const seriesItem: HeatmapSeriesOption = {
    type: 'heatmap',
    datasetIndex: 0,
    encode: {
      x: 'x',
      y: 'y',
      value: 'value',
      tooltip: ['x', 'y', 'value'],
    },
    label: {
      show: !hasNarrowCells,
      // Cells span the full light->dark ramp, so no single ink color stays
      // readable on every background. A light halo (textBorderColor) outlines
      // dark ink so the value reads on both the pale low cells and the deep
      // high cells -- this is the "numbers are confusing" legibility fix; the
      // sequential ramp above already lets color carry magnitude so the number
      // is now confirmation, not the sole signal.
      color: COLOR_TOKENS.chrome.labelInk,
      textBorderColor: COLOR_TOKENS.chrome.labelHalo,
      textBorderWidth: STYLE_TOKENS.strokeWidth.medium,
      formatter: (params: Readonly<{ readonly value?: unknown }>) => {
        const val = isHeatmapCell(params.value) ? params.value.value : undefined
        return val === undefined || Number.isNaN(val) ? '' : formatValue(val, options?.valueFormat)
      },
    },
  }

  const isBottomVisualMap =
    options?.visualMapTop === undefined &&
    (options?.visualMapOrient ?? 'horizontal') === 'horizontal'

  const visualMapOption: VisualMapComponentOption = {
    min: finalMinVal,
    max: finalMaxVal,
    calculable: true,
    orient: options?.visualMapOrient ?? 'horizontal',
    left: options?.visualMapLeft ?? 'center',
    ...getVisualMapVerticalPosition(options?.visualMapTop, 4),
    type: options?.visualMapType ?? 'continuous',
    formatter: formatCompactVisualMapLabel,
    dimension: 2,
    inRange: {
      color:
        options?.visualMapColor && options.visualMapColor.length > 0
          ? [...options.visualMapColor]
          : [...DEFAULT_SEQUENTIAL_COLOR_GRADIENT],
    },
  }

  const opt: EChartsOption = {
    dataset: [dataset],
    tooltip: {
      position: 'top',
      formatter: asTooltipFormatter((param: HeatmapTooltipParam) =>
        formatTooltip(
          param,
          xAxisLabel,
          yAxisLabel,
          options?.valueLabel ?? valueProp ?? 'Value',
          // The y axis has categories, so its format is not for the cell value.
          getValueFormatter({ valueFormat: options?.valueFormat }),
        ),
      ),
    },
    grid: {
      // The y axis name is above the grid, so it needs space below a title or a subtitle.
      top: options?.description ? 78 : options?.title ? 60 : '8%',
      bottom: isBottomVisualMap ? (xAxisRotate > 0 ? 124 : 108) : 40,
    },
    xAxis: {
      type: 'category',
      data: [...xAxisData], // Keeping explicit categories for order control
      name: xAxisLabel,
      splitArea: { show: true },
      axisLabel: { rotate: xAxisRotate, interval: xAxisInterval },
    },
    yAxis: {
      type: 'category',
      data: [...yAxisData],
      name: yAxisLabel,
      splitArea: { show: true },
    },
    visualMap: visualMapOption,
    series: [seriesItem],
    ...getLegendEntry(options),
  }

  return opt
}
