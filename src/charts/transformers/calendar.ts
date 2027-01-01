import { escapeTooltipText } from './tooltip'
import type {
  EChartsOption,
  CalendarComponentOption,
  HeatmapSeriesOption,
  VisualMapComponentOption,
} from 'echarts'
import * as R from 'remeda'
import type { BaseTransformerOptions, BasesData } from './base'
import { formatValue } from './formatters'
import { getNestedValue, safeToString } from './bases-values'
import { withItemNotes, type NotedItemOption } from './item-notes'
import { formatCompactVisualMapLabel, getVisualMapVerticalPosition } from './visual-map'
import { DEFAULT_SEQUENTIAL_COLOR_GRADIENT } from './palette'
import { STYLE_TOKENS } from './tokens'

export interface CalendarTransformerOptions extends BaseTransformerOptions {
  readonly valueProp?: string
}

interface CalendarPoint {
  readonly date: string
  readonly value: number
  readonly row: unknown
}

// ECharts heatmap data values are `[date, value]` pairs and must stay mutable
// arrays (echarts' HeatmapDataValue = OptionDataValue[]). The `Mutable` prefix
// opts this out of `type-declaration-immutability`; the `Option` suffix opts it
// out of `prefer-immutable-types` (which exempts echarts option types via
// `ignoreTypePattern`).
type MutableCalendarHeatmapValueOption = (string | number)[]
type MutableCalendarItemOption = NotedItemOption<MutableCalendarHeatmapValueOption>

interface TooltipItem {
  readonly value?: unknown
}

function isTooltipItemArray(
  params: TooltipItem | readonly TooltipItem[],
): params is readonly TooltipItem[] {
  return Array.isArray(params)
}

export function createCalendarChartOption(
  data: BasesData,
  dateProp: string,
  options?: CalendarTransformerOptions,
): EChartsOption {
  const valueProp = options?.valueProp

  const calendarData: ReadonlyArray<CalendarPoint> = R.pipe(
    data,
    R.map((item): CalendarPoint | null => {
      const dateRaw = getNestedValue(item, dateProp)
      const dateVal = safeToString(dateRaw)

      return !dateVal
        ? null
        : ((): CalendarPoint => {
            const val = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
            const finalVal = Number.isNaN(val) ? 0 : val
            return { date: dateVal, value: finalVal, row: item }
          })()
    }),
    R.filter((d): d is CalendarPoint => d !== null),
  )

  return calendarData.length === 0
    ? ((): EChartsOption => {
        const minDate = Temporal.Now.plainDateISO().toString()
        return {
          calendar: { range: [minDate, minDate] },
          series: [],
        }
      })()
    : ((): EChartsOption => {
        const sortedData: ReadonlyArray<CalendarPoint> = R.sortBy(calendarData, d => d.date)
        // @ts-expect-error - suppress strictNullChecks/type errors
        const minDate = sortedData[0].date
        // @ts-expect-error - suppress strictNullChecks/type errors
        const maxDate = sortedData[sortedData.length - 1].date

        const range: { readonly min: number; readonly max: number } = sortedData.reduce(
          (
            acc: { readonly min: number; readonly max: number },
            d,
          ): { readonly min: number; readonly max: number } => ({
            min: Math.min(acc.min, d.value),
            max: Math.max(acc.max, d.value),
          }),
          { min: Infinity, max: -Infinity },
        )

        const dataMin = range.min === Infinity ? 0 : range.min
        const dataMax = range.max === -Infinity ? 10 : range.max

        const minVal = options?.visualMapMin !== undefined ? options.visualMapMin : dataMin
        const maxVal = options?.visualMapMax !== undefined ? options.visualMapMax : dataMax

        // ECharts expects [date, value] pairs.
        const seriesData: ReadonlyArray<MutableCalendarItemOption> = R.map(
          sortedData,
          (d): MutableCalendarItemOption => withItemNotes([d.date, d.value], [d.row]),
        )

        const calendarItem: CalendarComponentOption = {
          top: 'middle',
          // ECharts forces cellSize's width back to 'auto' whenever both
          // `left` and `right` are set (they imply a fixed total width,
          // which conflicts with a fixed per-cell width) - see
          // mergeAndNormalizeLayoutParams/sizeCalculable in echarts'
          // CalendarModel. Setting only `left` lets our explicit cellSize
          // stick, so day cells render as small GitHub-style squares
          // instead of stretching to fill the container (which, for a
          // short date range, collapses into a few wide solid bands).
          // A 53-week year at 11px/cell is 583px wide, fitting within a
          // ~668px pane with room on both sides for day labels and margin.
          left: 'center',
          cellSize: [11, 11],
          range: [minDate, maxDate],
          itemStyle: {
            borderWidth: STYLE_TOKENS.strokeWidth.hairline,
          },
          yearLabel: { show: false },
        }

        const seriesItem: HeatmapSeriesOption = {
          type: 'heatmap',
          coordinateSystem: 'calendar',
          data: [...seriesData],
        }

        const visualMapOption: VisualMapComponentOption = {
          min: minVal,
          max: maxVal,
          calculable: true,
          orient: options?.visualMapOrient ?? 'horizontal',
          left: options?.visualMapLeft ?? 'center',
          ...getVisualMapVerticalPosition(options?.visualMapTop, '5%'),
          type: options?.visualMapType ?? 'continuous',
          formatter: formatCompactVisualMapLabel,
          // Daily activity is a magnitude, so default to the shared sequential
          // single-hue blue ramp (light = low, dark = high) instead of ECharts'
          // built-in blue->green->red rainbow visualMap, which encoded
          // magnitude as hue and read as unordered. A view can still override
          // the ramp via visualMapColor (see the CustomColor variant).
          inRange: {
            color:
              options?.visualMapColor && options.visualMapColor.length > 0
                ? [...options.visualMapColor]
                : [...DEFAULT_SEQUENTIAL_COLOR_GRADIENT],
          },
        }

        return {
          tooltip: {
            position: 'top',
            formatter: (params: TooltipItem | readonly TooltipItem[]) => {
              const item: TooltipItem | undefined = isTooltipItemArray(params) ? params[0] : params
              const val: unknown = item?.value
              return !val || !Array.isArray(val)
                ? ''
                : `${escapeTooltipText(String(val[0]))} : ${escapeTooltipText(formatValue(val[1], options?.valueFormat))}`
            },
          },
          visualMap: visualMapOption,
          calendar: calendarItem,
          series: [seriesItem],
        }
      })()
}
