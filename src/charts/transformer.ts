import {
  hasRedundantLegend,
  isLowChart,
  isNarrowChart,
  isSmallChart,
  moveXAxisNameBelow,
  raisePlot,
} from './compact-layout'
import type { EChartsOption } from 'echarts'
import { isRecord } from './transformers/bases-values'
import { getHeaderLayout } from './transformers/legend'
import { getTitleOption } from './transformers/title'
import { applyValueFormats } from './value-formats'

import type { PieTransformerOptions } from './transformers/pie'
import { createPieChartOption } from './transformers/pie'
import type { FunnelTransformerOptions } from './transformers/funnel'
import { createFunnelChartOption } from './transformers/funnel'
import type { RadarTransformerOptions } from './transformers/radar'
import { createRadarChartOption } from './transformers/radar'
import type { GaugeTransformerOptions } from './transformers/gauge'
import { createGaugeChartOption } from './transformers/gauge'
import type { ScatterPointOptions } from './transformers/scatter-points'
import { createScatterChartOption } from './transformers/scatter'
import { createEffectScatterChartOption } from './transformers/effect-scatter'
import type { HeatmapTransformerOptions } from './transformers/heatmap'
import { createHeatmapChartOption } from './transformers/heatmap'
import type { CandlestickTransformerOptions } from './transformers/candlestick'
import { createCandlestickChartOption } from './transformers/candlestick'
import type { TreemapTransformerOptions } from './transformers/treemap'
import { createTreemapChartOption } from './transformers/treemap'
import type { BoxplotTransformerOptions } from './transformers/boxplot'
import { createBoxplotChartOption } from './transformers/boxplot'
import type { ChordTransformerOptions } from './transformers/chord'
import { createChordChartOption } from './transformers/chord'
import type { SankeyTransformerOptions } from './transformers/sankey'
import { createSankeyChartOption } from './transformers/sankey'
import type { GraphTransformerOptions } from './transformers/graph'
import { createGraphChartOption } from './transformers/graph'
import type { SunburstTransformerOptions } from './transformers/hierarchy'
import { createSunburstChartOption, createTreeChartOption } from './transformers/hierarchy'
import type { ThemeRiverTransformerOptions } from './transformers/theme-river'
import { createThemeRiverChartOption } from './transformers/theme-river'
import type { CalendarTransformerOptions } from './transformers/calendar'
import { createCalendarChartOption } from './transformers/calendar'
import type { ParallelTransformerOptions } from './transformers/parallel'
import { createParallelChartOption } from './transformers/parallel'
import type { CartesianTransformerOptions } from './transformers/cartesian'
import { createCartesianChartOption } from './transformers/cartesian'
import type { LinesTransformerOptions } from './transformers/lines'
import { createLinesChartOption } from './transformers/lines'
import type { PictorialBarTransformerOptions } from './transformers/pictorial-bar'
import { createPictorialBarChartOption } from './transformers/pictorial-bar'
import type { GanttTransformerOptions } from './transformers/gantt'
import { createGanttChartOption } from './transformers/gantt'
import { createWaterfallChartOption } from './transformers/waterfall'
import type { WaterfallTransformerOptions } from './transformers/waterfall'
import { createParetoChartOption } from './transformers/pareto'
import type { HistogramTransformerOptions } from './transformers/histogram'
import { createHistogramChartOption } from './transformers/histogram'
import type { BulletTransformerOptions } from './transformers/bullet'
import { createBulletChartOption } from './transformers/bullet'
import type { RadialBarTransformerOptions } from './transformers/radial-bar'
import { createRadialBarChartOption } from './transformers/radial-bar'
import type { PolarLineTransformerOptions } from './transformers/polar-line'
import { createPolarLineChartOption } from './transformers/polar-line'
import { createPolarScatterChartOption } from './transformers/polar-scatter'
import type { MapTransformerOptions } from './transformers/map'
import { createMapChartOption } from './transformers/map'
import type { ComboTransformerOptions } from './transformers/combo'
import { createComboChartOption } from './transformers/combo'
import type { ChartType, BasesData } from './transformers/base'

export type ChartTransformerOptions =
  | CartesianTransformerOptions
  | MapTransformerOptions
  | LinesTransformerOptions
  | PieTransformerOptions
  | FunnelTransformerOptions
  | ScatterPointOptions
  | RadarTransformerOptions
  | GaugeTransformerOptions
  | HeatmapTransformerOptions
  | CandlestickTransformerOptions
  | TreemapTransformerOptions
  | BoxplotTransformerOptions
  | SankeyTransformerOptions
  | ChordTransformerOptions
  | GraphTransformerOptions
  | SunburstTransformerOptions
  | ThemeRiverTransformerOptions
  | CalendarTransformerOptions
  | ParallelTransformerOptions
  | PictorialBarTransformerOptions
  | GanttTransformerOptions
  | HistogramTransformerOptions
  | BulletTransformerOptions
  | RadialBarTransformerOptions
  | PolarLineTransformerOptions
  | WaterfallTransformerOptions
  | ComboTransformerOptions

// Helper to cast options
function asOptions<T>(options: unknown): T {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- generic type bridge from the per-chart-type options union to the specific transformer's options type.
  return options as T
}

// Map of chart types to their transformer functions
const transformerMap: Readonly<
  Record<string, (data: BasesData, xProp: string, yProp: string, options: unknown) => EChartsOption>
> = {
  bar: (data, xProp, yProp, options): EChartsOption =>
    createCartesianChartOption(data, xProp, yProp, 'bar', asOptions(options)),
  line: (data, xProp, yProp, options): EChartsOption =>
    createCartesianChartOption(data, xProp, yProp, 'line', asOptions(options)),
  lines: (data, xProp, yProp, options): EChartsOption =>
    createLinesChartOption(data, xProp, yProp, asOptions(options)),
  pie: (data, xProp, yProp, options): EChartsOption =>
    createPieChartOption(data, xProp, yProp, asOptions(options)),
  rose: (data, xProp, yProp, options): EChartsOption =>
    createPieChartOption(data, xProp, yProp, {
      roseType: 'area',
      ...asOptions<PieTransformerOptions>(options),
    }),
  funnel: (data, xProp, yProp, options): EChartsOption =>
    createFunnelChartOption(data, xProp, yProp, asOptions<FunnelTransformerOptions>(options)),
  radar: (data, xProp, yProp, options): EChartsOption =>
    createRadarChartOption(data, xProp, yProp, asOptions(options)),
  gauge: (data, _, yProp, options): EChartsOption =>
    createGaugeChartOption(data, yProp, asOptions(options)),
  bubble: (data, xProp, yProp, options): EChartsOption =>
    createScatterChartOption(data, xProp, yProp, asOptions(options)),
  scatter: (data, xProp, yProp, options): EChartsOption =>
    createScatterChartOption(data, xProp, yProp, asOptions(options)),
  effectScatter: (data, xProp, yProp, options): EChartsOption =>
    createEffectScatterChartOption(data, xProp, yProp, asOptions(options)),
  heatmap: (data, xProp, yProp, options): EChartsOption =>
    createHeatmapChartOption(data, xProp, yProp, asOptions(options)),
  candlestick: (data, xProp, _, options): EChartsOption =>
    createCandlestickChartOption(data, xProp, asOptions(options)),
  treemap: (data, xProp, yProp, options): EChartsOption =>
    createTreemapChartOption(data, xProp, yProp, asOptions(options)),
  boxplot: (data, xProp, yProp, options): EChartsOption =>
    createBoxplotChartOption(data, xProp, yProp, asOptions(options)),
  sankey: (data, xProp, yProp, options): EChartsOption =>
    createSankeyChartOption(data, xProp, yProp, asOptions(options)),
  chord: (data, xProp, yProp, options): EChartsOption =>
    createChordChartOption(data, xProp, yProp, asOptions(options)),
  graph: (data, xProp, yProp, options): EChartsOption =>
    createGraphChartOption(data, xProp, yProp, asOptions(options)),
  sunburst: (data, xProp, _, options): EChartsOption =>
    createSunburstChartOption(data, xProp, asOptions(options)),
  tree: (data, xProp, _, options): EChartsOption =>
    createTreeChartOption(data, xProp, asOptions(options)),
  themeRiver: (data, xProp, _, options): EChartsOption =>
    createThemeRiverChartOption(data, xProp, asOptions(options)),
  calendar: (data, xProp, _, options): EChartsOption =>
    createCalendarChartOption(data, xProp, asOptions(options)),
  parallel: (data, xProp, _, options): EChartsOption =>
    createParallelChartOption(data, xProp, asOptions(options)),
  pictorialBar: (data, xProp, yProp, options): EChartsOption =>
    createPictorialBarChartOption(data, xProp, yProp, asOptions(options)),
  gantt: (data, _, __, options): EChartsOption => createGanttChartOption(data, asOptions(options)),
  waterfall: (data, xProp, yProp, options): EChartsOption =>
    createWaterfallChartOption(data, xProp, yProp, asOptions(options)),
  pareto: (data, xProp, yProp, options): EChartsOption =>
    createParetoChartOption(data, xProp, yProp, asOptions(options)),
  histogram: (data, _, yProp, options): EChartsOption =>
    createHistogramChartOption(data, yProp, asOptions(options)),
  bullet: (data, xProp, yProp, options): EChartsOption =>
    createBulletChartOption(data, xProp, yProp, asOptions(options)),
  radialBar: (data, xProp, yProp, options): EChartsOption =>
    createRadialBarChartOption(data, xProp, yProp, asOptions(options)),
  polarLine: (data, xProp, yProp, options): EChartsOption =>
    createPolarLineChartOption(data, xProp, yProp, asOptions(options)),
  polarScatter: (data, xProp, yProp, options): EChartsOption =>
    createPolarScatterChartOption(data, xProp, yProp, asOptions(options)),
  map: (data, _, _yProp, options): EChartsOption => {
    const opts = asOptions<MapTransformerOptions>(options)
    return createMapChartOption(data, opts.mapName, opts)
  },
  combo: (data, xProp, yProp, options): EChartsOption =>
    createComboChartOption(data, xProp, yProp, asOptions(options)),
}

function applyTitleOption(
  rawOption: EChartsOption,
  titleOpt: ReturnType<typeof getTitleOption>,
): EChartsOption {
  if (!titleOpt) {
    return rawOption
  }

  if (!rawOption.title) {
    return {
      ...rawOption,
      title: titleOpt,
    }
  }

  if (Array.isArray(rawOption.title)) {
    return {
      ...rawOption,
      title: [...rawOption.title, titleOpt],
    }
  }

  if (isRecord(rawOption.title)) {
    const text =
      typeof rawOption.title['text'] === 'string' && rawOption.title['text'].length > 0
        ? rawOption.title['text']
        : titleOpt.text
    const subtext =
      typeof rawOption.title['subtext'] === 'string' && rawOption.title['subtext'].length > 0
        ? rawOption.title['subtext']
        : titleOpt.subtext
    return {
      ...rawOption,
      title: {
        ...titleOpt,
        ...rawOption.title,
        ...(text !== undefined ? { text } : {}),
        ...(subtext !== undefined ? { subtext } : {}),
      },
    }
  }

  return rawOption
}

function applyHeaderGridOffset(
  option: EChartsOption,
  options?: ChartTransformerOptions,
): EChartsOption {
  const { gridTop } = getHeaderLayout(options)
  if (gridTop === undefined) {
    return option
  }

  if (Array.isArray(option.grid)) {
    return option
  }

  if (isRecord(option.grid)) {
    if (option.grid['top'] !== undefined) {
      return option
    }
    return {
      ...option,
      grid: {
        ...option.grid,
        top: gridTop,
      },
    }
  }

  if (option.xAxis !== undefined || option.yAxis !== undefined) {
    return {
      ...option,
      grid: {
        top: gridTop,
      },
    }
  }

  return option
}

function buildChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  chartType: ChartType,
  options?: ChartTransformerOptions,
): EChartsOption {
  const transformer = transformerMap[chartType]

  const rawOption: EChartsOption = transformer
    ? transformer(data, xProp, yProp, options)
    : createCartesianChartOption(data, xProp, yProp, 'bar', asOptions(options))

  const titleOpt = getTitleOption(options)
  const optionWithTitle: EChartsOption = applyTitleOption(rawOption, titleOpt)
  return applyValueFormats(applyHeaderGridOffset(optionWithTitle, options), chartType, options)
}

/**
 * Transforms Bases data into an ECharts option object. The size of the chart
 * in the options sets how much space the parts around the plot can use.
 */
export function transformDataToChartOption(
  data: BasesData,
  xProp: string,
  yProp: string,
  chartType: ChartType = 'bar',
  options?: ChartTransformerOptions,
): EChartsOption {
  const layoutOptions = isLowChart(options) ? { ...options, description: undefined } : options
  const option: Readonly<EChartsOption> = buildChartOption(
    data,
    xProp,
    yProp,
    chartType,
    layoutOptions,
  )
  const compactOption: Readonly<EChartsOption> =
    isSmallChart(options) && hasRedundantLegend(option)
      ? buildChartOption(data, xProp, yProp, chartType, { ...layoutOptions, legend: false })
      : option
  const raisedOption: Readonly<EChartsOption> = isLowChart(options)
    ? raisePlot(compactOption)
    : compactOption
  return isNarrowChart(options) ? moveXAxisNameBelow(raisedOption) : raisedOption
}

export {
  type ChartType,
  type BaseTransformerOptions,
  type BasesData,
  type RowMetadata,
} from './transformers/base'
export { type CartesianTransformerOptions } from './transformers/cartesian'
export { type LinesTransformerOptions } from './transformers/lines'
export { type PieTransformerOptions } from './transformers/pie'
export { type FunnelTransformerOptions } from './transformers/funnel'
export { type ScatterPointOptions } from './transformers/scatter-points'
export { type RadarTransformerOptions } from './transformers/radar'
export { type GaugeTransformerOptions } from './transformers/gauge'
export { type HeatmapTransformerOptions } from './transformers/heatmap'
export { type CandlestickTransformerOptions } from './transformers/candlestick'
export { type TreemapTransformerOptions } from './transformers/treemap'
export { type BoxplotTransformerOptions } from './transformers/boxplot'
export { type SankeyTransformerOptions } from './transformers/sankey'
export { type ChordTransformerOptions } from './transformers/chord'
export { type GraphTransformerOptions } from './transformers/graph'
export {
  type SunburstTransformerOptions,
  type TreeTransformerOptions,
} from './transformers/hierarchy'
export { type ThemeRiverTransformerOptions } from './transformers/theme-river'
export { type CalendarTransformerOptions } from './transformers/calendar'
export { type ParallelTransformerOptions } from './transformers/parallel'
export { type GanttTransformerOptions } from './transformers/gantt'
export { type WaterfallTransformerOptions } from './transformers/waterfall'
export { type ParetoTransformerOptions } from './transformers/pareto'
export { type HistogramTransformerOptions } from './transformers/histogram'
export { type BulletTransformerOptions } from './transformers/bullet'
export { type RadialBarTransformerOptions } from './transformers/radial-bar'
export { type PolarLineTransformerOptions } from './transformers/polar-line'
export { type MapTransformerOptions } from './transformers/map'
export { type ComboTransformerOptions, createComboChartOption } from './transformers/combo'
