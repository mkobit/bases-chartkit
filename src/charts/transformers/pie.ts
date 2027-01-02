import type { EChartsOption, PieSeriesOption, DatasetComponentOption } from 'echarts'
import type { BaseTransformerOptions, BasesData } from './base'
import { getNestedValue, isRecord, safeToString } from './bases-values'
import {
  estimateTextWidth,
  getLegendOption,
  LEGEND_ICON_GAP_PX,
  resolveLegendPosition,
} from './legend'
import { resolveCircularLayout } from './circular-layout'
import { isSmallChart } from '../compact-layout'
import { getItemNotes, type ItemNotes } from './item-notes'
import { asTooltipFormatter, escapeTooltipText } from './tooltip'
import { formatValue } from './formatters'
import { COLOR_TOKENS, STYLE_TOKENS } from './tokens'
import * as R from 'remeda'

export interface PieTransformerOptions extends BaseTransformerOptions {
  readonly roseType?: 'radius' | 'area'
  readonly innerRadius?: string | number
  readonly outerRadius?: string | number
  readonly radius?: string | number | readonly (string | number)[]
  readonly donut?: boolean
  readonly padAngle?: number
  readonly borderRadius?: number
  readonly theme?: string
}

interface PieDataPoint extends ItemNotes {
  readonly name: string
  readonly value: number
}

interface PieRow {
  readonly name: string
  readonly value: number
  readonly row: unknown
}

export interface PieTooltipParam {
  readonly name: string
  // Not a number: ECharts' CallbackDataParams.value is built from
  // getRawValue(), which for an object-row dataset source with no dim
  // argument returns the WHOLE raw row (retrieveRawValue in
  // node_modules/echarts/lib/data/helper/dataProvider.js only narrows to a
  // single dim's value when one is explicitly passed) -- so this is the raw
  // `PieDataPoint` row `{name, value}`, not the number by itself. Confirmed
  // live: treating it as a number rendered the tooltip as "[object Object]".
  readonly value: unknown
  // PieSeriesModel.getDataParams (node_modules/echarts/lib/chart/pie/PieSeries.js)
  // computes and injects this -- it's not part of the raw dataset row.
  readonly percent?: number
  readonly marker?: string
}

function isPieDataRow(val: unknown): val is PieDataPoint {
  return isRecord(val) && typeof val['value'] === 'number'
}

// The default tooltip (no formatter) shows only "name: value" -- for
// rose/pie's angle-or-radius-encoded wedges, the value alone doesn't convey
// how it compares to the whole, which is the more common thing a hover is
// trying to answer. Percent (already computed by ECharts, see PieTooltipParam
// above) makes that comparison explicit.
export function formatTooltip(param: PieTooltipParam, valueFormat?: string): string {
  const marker = param.marker ?? ''
  const rawValue = isPieDataRow(param.value) ? param.value.value : 0
  const value = valueFormat ? formatValue(rawValue, valueFormat) : rawValue.toLocaleString('en-US')
  const percentSuffix = typeof param.percent === 'number' ? ` (${param.percent}%)` : ''
  return `${marker}${escapeTooltipText(param.name)}: ${escapeTooltipText(value)}${percentSuffix}`
}

function resolveRadius(
  options?: PieTransformerOptions,
  circularRadius?: string,
): string | number | readonly (string | number)[] {
  if (options?.radius !== undefined) {
    if (typeof options.radius === 'string' || typeof options.radius === 'number') {
      return options.radius
    }
    return [...options.radius]
  }
  if (options?.innerRadius !== undefined || options?.outerRadius !== undefined) {
    return [options.innerRadius ?? (options.donut ? '40%' : 0), options.outerRadius ?? '70%']
  }
  if (options?.donut) {
    return ['40%', '70%']
  }
  if (options?.roseType) {
    return [20, circularRadius ?? '75%']
  }
  return '50%'
}

const MIN_PAGE_CONTROLS_WIDTH_PX = 75

export function createPieChartOption(
  data: BasesData,
  nameProp: string,
  valueProp: string,
  options?: PieTransformerOptions,
): EChartsOption {
  // Aggregate rows that share a name so duplicate categories sum into a
  // single slice instead of one per row. Iterate via keys + lookup rather than
  // R.entries() tuples, which eslint-plugin-functional reports as mutable.
  const grouped: Readonly<Record<string, readonly PieRow[]>> = R.pipe(
    data,
    R.map((item): PieRow => {
      const valRaw = getNestedValue(item, nameProp)
      const name = valRaw === undefined || valRaw === null ? 'Unknown' : safeToString(valRaw)

      const val = Number(getNestedValue(item, valueProp))
      return {
        name: name,
        value: Number.isNaN(val) ? 0 : val,
        row: item,
      }
    }),
    R.groupBy(d => d.name),
  )
  const normalizedData: ReadonlyArray<PieDataPoint> = R.map(
    R.keys(grouped),
    (name): PieDataPoint => ({
      name,
      value: R.sumBy(grouped[name] ?? [], d => d.value),
      ...getItemNotes((grouped[name] ?? []).map(d => d.row)),
    }),
  )

  const dataset: DatasetComponentOption = {
    source: normalizedData,
  }

  const circularLayout = resolveCircularLayout(options, {
    defaultRadius: '75%',
    sideLegendRadius: '55%',
  })
  const legend = getLegendOption(options)
  const legendPosition = resolveLegendPosition(options)
  const hasSideLegend =
    legend !== undefined && (legendPosition === 'left' || legendPosition === 'right')
  const hasChrome = legend !== undefined || Boolean(options?.title) || Boolean(options?.description)
  const isHorizontalLegend = legend?.orient === 'horizontal'
  const chartWidth = options?.containerWidth || (options?.isMobile ? 360 : 600)
  const legendPadding = 5
  const legendGap = 12
  const legendItemWidth = isHorizontalLegend ? 14 : 18
  const maxSideInset = Math.min(240, Math.floor(chartWidth * (isHorizontalLegend ? 0.48 : 1 / 3)))
  const legendWidth = Math.max(0, maxSideInset - legendGap - 2 * legendPadding)
  const longestNameWidth = Math.max(0, ...normalizedData.map(d => estimateTextWidth(d.name)))
  // ECharts bounds outside labels by the pie's layout rectangle. Reserve a
  // separate band for the legend. Short names need less than the maximum, but
  // the page controls of a long legend always need some space.
  const sideInset = isHorizontalLegend
    ? maxSideInset
    : Math.min(
        maxSideInset,
        Math.max(
          MIN_PAGE_CONTROLS_WIDTH_PX,
          legendItemWidth + LEGEND_ICON_GAP_PX + longestNameWidth,
        ) +
          legendGap +
          2 * legendPadding,
      )
  // On the horizontal scroll axis, page buttons and the current/total text
  // share the band with each name. Keep the name inside the scrolling area.
  const pageLabelLength = 2 * String(normalizedData.length).length + 1
  const pageControlsWidth = isHorizontalLegend ? 48 + 8 * pageLabelLength : 0

  const resolvedRadius = resolveRadius(options, circularLayout.radius)
  const hideLabels = isSmallChart(options) && legend !== undefined

  const seriesItem: PieSeriesOption = {
    type: 'pie',
    datasetIndex: 0,
    encode: {
      itemName: 'name',
      value: 'value',
    },
    ...(hasSideLegend
      ? {
          left: legendPosition === 'left' ? sideInset : 0,
          right: legendPosition === 'right' ? sideInset : 0,
          center: ['50%', circularLayout.center[1]],
          label: { bleedMargin: 6 },
          labelLine: { length: 8, length2: 8 },
        }
      : hasChrome
        ? { center: circularLayout.center }
        : {}),
    ...(hideLabels ? { label: { show: false }, labelLine: { show: false } } : {}),
    radius:
      typeof resolvedRadius === 'string' || typeof resolvedRadius === 'number'
        ? resolvedRadius
        : [...resolvedRadius],
    ...(options?.roseType ? { roseType: options.roseType } : {}),
    ...(options?.padAngle !== undefined ? { padAngle: options.padAngle } : {}),
    ...(options?.borderRadius !== undefined
      ? {
          itemStyle: {
            borderRadius: options.borderRadius,
          },
        }
      : {}),
    emphasis: {
      itemStyle: {
        shadowBlur: STYLE_TOKENS.shadowBlur.standard,
        shadowOffsetX: 0,
        shadowColor: COLOR_TOKENS.chrome.shadows.standard,
      },
    },
  }

  const opt: EChartsOption = {
    dataset: [dataset],
    series: [seriesItem],
    tooltip: {
      trigger: 'item',
      formatter: asTooltipFormatter((param: PieTooltipParam) =>
        formatTooltip(param, options?.valueFormat),
      ),
    },
    ...(legend
      ? {
          legend: hasSideLegend
            ? {
                ...legend,
                width: legendWidth,
                padding: legendPadding,
                itemWidth: legendItemWidth,
                textStyle: {
                  width: Math.max(
                    0,
                    legendWidth - legendItemWidth - LEGEND_ICON_GAP_PX - pageControlsWidth,
                  ),
                  overflow: 'truncate',
                },
                tooltip: { show: true },
              }
            : legend,
        }
      : {}),
    ...(options?.theme ? { theme: options.theme } : {}),
  }

  return opt
}
