import type { BasesOptions } from 'obsidian'
import type { RegisteredChartViewType } from '../../charts/registered-views'
import * as axis from './axis-chart-options'
import * as other from './other-chart-options'
import type { ViewOption } from './view-option'

/** The options of each view, in the order of the settings panel. */
export const VIEW_OPTIONS: Readonly<Record<RegisteredChartViewType, readonly ViewOption[]>> = {
  'area-chart': axis.AREA_OPTIONS,
  'bar-chart': axis.BAR_OPTIONS,
  'boxplot-chart': axis.BOXPLOT_OPTIONS,
  'bubble-chart': axis.BUBBLE_OPTIONS,
  'bullet-chart': axis.BULLET_OPTIONS,
  'calendar-chart': other.CALENDAR_OPTIONS,
  'candlestick-chart': axis.CANDLESTICK_OPTIONS,
  'chord-chart': other.CHORD_OPTIONS,
  'combo-chart': axis.COMBO_OPTIONS,
  'echarts': other.ECHARTS_VIEW_OPTIONS,
  'effect-scatter-chart': axis.EFFECT_SCATTER_OPTIONS,
  'funnel-chart': other.FUNNEL_OPTIONS,
  'gantt-chart': axis.GANTT_OPTIONS,
  'gauge-chart': other.GAUGE_OPTIONS,
  'graph-chart': other.GRAPH_OPTIONS,
  'heatmap-chart': axis.HEATMAP_OPTIONS,
  'histogram-chart': axis.HISTOGRAM_OPTIONS,
  'line-chart': axis.LINE_OPTIONS,
  'lines-chart': axis.LINES_OPTIONS,
  'map-chart': other.MAP_OPTIONS,
  'parallel-chart': other.PARALLEL_OPTIONS,
  'pareto-chart': axis.PARETO_OPTIONS,
  'pictorial-bar-chart': axis.PICTORIAL_BAR_OPTIONS,
  'pie-chart': other.PIE_OPTIONS,
  'polar-line-chart': other.POLAR_LINE_OPTIONS,
  'polar-scatter-chart': other.POLAR_SCATTER_OPTIONS,
  'radar-chart': other.RADAR_OPTIONS,
  'radial-bar-chart': other.RADIAL_BAR_OPTIONS,
  'rose-chart': other.ROSE_OPTIONS,
  'sankey-chart': other.SANKEY_OPTIONS,
  'scatter-chart': axis.SCATTER_OPTIONS,
  'stacked-bar-chart': axis.BAR_OPTIONS,
  'sunburst-chart': other.SUNBURST_OPTIONS,
  'theme-river-chart': other.THEME_RIVER_OPTIONS,
  'tree-chart': other.TREE_OPTIONS,
  'treemap-chart': other.TREEMAP_OPTIONS,
  'waterfall-chart': axis.WATERFALL_OPTIONS,
}

/** Makes the controls of the settings panel. The theme list includes the custom themes. */
export function makeViewControls(
  type: RegisteredChartViewType,
  customThemes: readonly string[] = [],
): BasesOptions[] {
  return VIEW_OPTIONS[type]
    .map(option => option.toControl())
    .map(control =>
      control.type === 'dropdown' && control.key === 'theme'
        ? {
            ...control,
            options: {
              ...control.options,
              ...Object.fromEntries(customThemes.map(name => [name, name])),
            },
          }
        : control,
    )
}
