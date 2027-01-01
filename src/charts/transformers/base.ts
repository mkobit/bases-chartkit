export type ChartType =
  | 'bar'
  | 'line'
  | 'lines'
  | 'pie'
  | 'scatter'
  | 'effectScatter'
  | 'bubble'
  | 'radar'
  | 'funnel'
  | 'gauge'
  | 'heatmap'
  | 'candlestick'
  | 'treemap'
  | 'boxplot'
  | 'sankey'
  | 'chord'
  | 'graph'
  | 'sunburst'
  | 'tree'
  | 'themeRiver'
  | 'calendar'
  | 'parallel'
  | 'rose'
  | 'pictorialBar'
  | 'gantt'
  | 'waterfall'
  | 'pareto'
  | 'histogram'
  | 'bullet'
  | 'radialBar'
  | 'polarLine'
  | 'polarScatter'
  | 'map'
  | 'combo'

export type BasesData = ReadonlyArray<Readonly<Record<string, unknown>>>
export type { RowMetadata } from './bases-values'

export interface VisualMapOptions {
  readonly visualMapMin?: number | undefined
  readonly visualMapMax?: number | undefined
  readonly visualMapColor?: readonly string[] | undefined
  readonly visualMapOrient?: 'horizontal' | 'vertical' | undefined
  readonly visualMapType?: 'continuous' | 'piecewise' | undefined
  readonly visualMapLeft?: string | number | undefined
  readonly visualMapTop?: string | number | undefined
}

export interface BaseTransformerOptions extends VisualMapOptions {
  readonly title?: string | undefined
  readonly description?: string | undefined
  readonly legend?: boolean | undefined
  readonly legendPosition?: 'top' | 'bottom' | 'left' | 'right' | undefined
  readonly legendOrient?: 'horizontal' | 'vertical' | undefined
  readonly xAxisLabel?: string | undefined
  readonly yAxisLabel?: string | undefined
  readonly xAxisLabelRotate?: number | undefined
  readonly flipAxis?: boolean | undefined
  readonly isMobile?: boolean | undefined
  readonly containerWidth?: number | undefined
  readonly containerHeight?: number | undefined
  readonly upColor?: string | undefined
  readonly downColor?: string | undefined
  readonly isDarkMode?: boolean | undefined
  readonly theme?: string | undefined
  readonly xAxisFormat?: string | undefined
  readonly yAxisFormat?: string | undefined
  readonly valueFormat?: string | undefined
}

export const LARGE_SERIES_OPTIONS = {
  large: true,
  largeThreshold: 2_000,
  progressive: 4_000,
  progressiveThreshold: 3_000,
} as const

export const PROGRESSIVE_SERIES_OPTIONS = {
  progressive: 4_000,
  progressiveThreshold: 3_000,
} as const
