// The options of the charts that have an x-axis and a y-axis.
import { z } from 'zod'
import { t } from '../../lang/text'
import {
  AXIS_OPTIONS,
  FLIP_AXIS,
  HOST_OPTIONS,
  LEGEND_OPTIONS,
  SERIES_CHART_OPTIONS,
  STYLE_OPTIONS,
  TEXT_OPTIONS,
  VISUAL_MAP_OPTIONS,
  X_AXIS_FORMAT,
  X_AXIS_LABEL,
  Y_AXIS_FORMAT,
  Y_AXIS_LABEL,
} from './common-options'
import {
  choiceOption,
  numberOption,
  openChoiceOption,
  propertyOption,
  sizeOption,
  textOption,
  toggleOption,
} from './view-option'

const SMOOTH = toggleOption({
  key: 'smooth',
  label: () => t('views.line.smooth'),
  description: 'Draws curves between the points, not straight lines.',
  default: false,
})

const SHOW_SYMBOL = toggleOption({
  key: 'showSymbol',
  label: () => t('views.line.show_symbol'),
  description: 'Shows a symbol at each point of a line.',
  default: true,
})

export const BAR_OPTIONS = [...SERIES_CHART_OPTIONS, ...AXIS_OPTIONS, FLIP_AXIS]

export const LINE_OPTIONS = [
  ...BAR_OPTIONS,
  SMOOTH,
  SHOW_SYMBOL,
  toggleOption({
    key: 'areaStyle',
    label: () => t('views.line.area_style'),
    description: 'Fills the area below each line.',
    default: false,
  }),
]

export const AREA_OPTIONS = [
  ...BAR_OPTIONS,
  toggleOption({
    key: 'smooth',
    label: () => t('views.area.smooth'),
    description: 'Draws curves between the points, not straight lines.',
    default: false,
  }),
  toggleOption({
    key: 'showSymbol',
    label: () => t('views.area.show_symbol'),
    description: 'Shows a symbol at each point of a line.',
    default: true,
  }),
  toggleOption({
    key: 'stack',
    label: () => t('views.area.stack'),
    description: 'Puts the areas of the series on top of each other.',
    default: false,
  }),
]

export const BOXPLOT_OPTIONS = [...SERIES_CHART_OPTIONS, ...AXIS_OPTIONS]

const SYMBOL_SIZE_DESCRIPTION = 'The property for the size of each point.'

export const BUBBLE_OPTIONS = [
  ...SERIES_CHART_OPTIONS,
  ...AXIS_OPTIONS,
  propertyOption({
    key: 'sizeProp',
    label: () => t('views.bubble.size_prop'),
    placeholder: () => t('views.bubble.size_prop_placeholder'),
    description: SYMBOL_SIZE_DESCRIPTION,
  }),
]

export const SCATTER_OPTIONS = [
  ...SERIES_CHART_OPTIONS,
  ...AXIS_OPTIONS,
  propertyOption({
    key: 'sizeProp',
    label: () => t('views.scatter.size_prop'),
    placeholder: () => t('views.scatter.size_prop_placeholder'),
    description: SYMBOL_SIZE_DESCRIPTION,
  }),
  ...VISUAL_MAP_OPTIONS,
]

export const EFFECT_SCATTER_OPTIONS = [
  ...SERIES_CHART_OPTIONS,
  ...AXIS_OPTIONS,
  propertyOption({
    key: 'sizeProp',
    label: () => t('views.effect_scatter.size_prop'),
    placeholder: () => t('views.effect_scatter.size_prop_placeholder'),
    description: SYMBOL_SIZE_DESCRIPTION,
  }),
  ...VISUAL_MAP_OPTIONS,
]

export const COMBO_PRIMARY_TYPE = choiceOption({
  key: 'primaryType',
  label: () => t('views.combo.primary_type'),
  description: 'The type of the primary series.',
  default: 'bar',
  choices: {
    bar: () => t('views.combo.types.bar'),
    line: () => t('views.combo.types.line'),
  },
})

export const COMBO_OVERLAY_TYPE = choiceOption({
  key: 'overlayType',
  label: () => t('views.combo.overlay_type'),
  description: 'The type of the overlay series.',
  default: 'line',
  choices: {
    line: () => t('views.combo.types.line'),
    bar: () => t('views.combo.types.bar'),
    scatter: () => t('views.combo.types.scatter'),
  },
})

export const COMBO_OPTIONS = [
  ...SERIES_CHART_OPTIONS,
  ...AXIS_OPTIONS,
  COMBO_PRIMARY_TYPE,
  toggleOption({
    key: 'primaryStack',
    label: () => t('views.combo.primary_stack'),
    description:
      'Puts the primary series on top of each other. The default is true if the view has a series property.',
  }),
  propertyOption({
    key: 'overlayProp',
    label: () => t('views.combo.overlay_prop'),
    placeholder: () => t('views.combo.overlay_prop_placeholder'),
    description: 'The property for the values of the overlay series.',
  }),
  COMBO_OVERLAY_TYPE,
  toggleOption({
    key: 'overlayDualAxis',
    label: () => t('views.combo.overlay_dual_axis'),
    description: 'Gives the overlay series its own y-axis on the right.',
    default: true,
  }),
  textOption({
    key: 'overlayYAxisLabel',
    label: () => t('views.combo.overlay_y_label'),
    placeholder: () => t('views.combo.overlay_y_label_placeholder'),
    description:
      'The title of the overlay axis. The default is the display name of the overlay property.',
  }),
  textOption({
    key: 'overlayYAxisFormat',
    label: () => t('views.combo.overlay_y_format'),
    placeholder: () => t('views.combo.overlay_y_format_placeholder'),
    description: 'The format of the labels on the overlay axis.',
    examples: ['%', 'currency:USD', 'compact'],
  }),
  SMOOTH,
  SHOW_SYMBOL,
]

/** Obsidian can write `true` as a boolean or as text. */
export const SYMBOL_REPEAT = {
  ...choiceOption({
    key: 'symbolRepeat',
    label: () => t('views.pictorial_bar.symbol_repeat'),
    description: '',
    default: 'true',
    choices: {
      false: () => t('views.pictorial_bar.symbol_repeat_options.false'),
      true: () => t('views.pictorial_bar.symbol_repeat_options.true'),
      fixed: () => t('views.pictorial_bar.symbol_repeat_options.fixed'),
    },
  }),
  schema: z.union([z.boolean(), z.enum(['true', 'false', 'fixed'])]).meta({
    description:
      'Repeats the symbol along the bar. The value "fixed" repeats it to the end of the axis, and the bar shows a part of the symbols.',
    default: true,
  }),
}

export const SYMBOL_SIZE = sizeOption({
  key: 'symbolSize',
  label: () => t('views.pictorial_bar.symbol_size'),
  placeholder: () => t('views.pictorial_bar.symbol_size_placeholder'),
  description: 'The size of the symbol, in pixels or as a percentage of the bar width.',
  default: '100%',
})

export const PICTORIAL_BAR_OPTIONS = [
  ...BAR_OPTIONS,
  openChoiceOption({
    key: 'symbol',
    label: () => t('views.pictorial_bar.symbol'),
    description:
      'The symbol of the bars. An SVG path starts with "path://", and an image starts with "image://".',
    default: 'circle',
    otherText: '^(path|image)://',
    choices: {
      circle: () => t('views.pictorial_bar.symbol_options.circle'),
      rect: () => t('views.pictorial_bar.symbol_options.rect'),
      roundRect: () => t('views.pictorial_bar.symbol_options.roundRect'),
      triangle: () => t('views.pictorial_bar.symbol_options.triangle'),
      diamond: () => t('views.pictorial_bar.symbol_options.diamond'),
      pin: () => t('views.pictorial_bar.symbol_options.pin'),
      arrow: () => t('views.pictorial_bar.symbol_options.arrow'),
      none: () => t('views.pictorial_bar.symbol_options.none'),
    },
  }),
  SYMBOL_REPEAT,
  toggleOption({
    key: 'symbolClip',
    label: () => t('views.pictorial_bar.symbol_clip'),
    description: 'Cuts the last symbol to show the exact value.',
    default: true,
  }),
  SYMBOL_SIZE,
]

const LEGEND_AND_STYLE_OPTIONS = [...LEGEND_OPTIONS, ...STYLE_OPTIONS]

export const PARETO_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.pareto.category_prop'),
    placeholder: () => t('views.common.x_axis_prop_placeholder'),
    description: 'The property for the category of each bar.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.pareto.value_prop'),
    placeholder: () => t('views.common.y_axis_prop_placeholder'),
    description: 'The property for the value that the chart adds and sorts.',
    required: true,
  }),
  ...LEGEND_AND_STYLE_OPTIONS,
  ...AXIS_OPTIONS,
]

export const WATERFALL_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.waterfall.category_prop'),
    placeholder: () => t('views.common.x_axis_prop_placeholder'),
    description: 'The property for the category of each step.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.waterfall.value_prop'),
    placeholder: () => t('views.common.y_axis_prop_placeholder'),
    description: 'The property for the change that each step makes.',
    required: true,
  }),
  ...LEGEND_AND_STYLE_OPTIONS,
  propertyOption({
    key: 'totalProp',
    label: () => t('views.waterfall.total_prop'),
    placeholder: () => t('views.waterfall.total_prop_placeholder'),
    description: 'A checkbox property. A true value makes the bar an absolute total.',
  }),
  ...AXIS_OPTIONS,
  FLIP_AXIS,
]

export const BIN_COUNT = numberOption({
  key: 'binCount',
  label: () => t('views.histogram.bin_count'),
  placeholder: () => t('views.histogram.bin_count_placeholder'),
  description: 'The number of bins. The default comes from the data.',
  minimum: 1,
})

export const HISTOGRAM_OPTIONS = [
  propertyOption({
    key: 'valueProp',
    label: () => t('views.histogram.value_prop'),
    placeholder: () => t('views.histogram.value_placeholder'),
    description: 'The number property that the chart divides into bins.',
    required: true,
  }),
  BIN_COUNT,
  ...LEGEND_AND_STYLE_OPTIONS,
  ...AXIS_OPTIONS,
  FLIP_AXIS,
]

export const BULLET_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.bullet.category_prop'),
    placeholder: () => t('views.bullet.category_placeholder'),
    description: 'The property for the category of each bar.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.bullet.value_prop'),
    placeholder: () => t('views.bullet.value_placeholder'),
    description: 'The property for the measured value.',
    required: true,
  }),
  propertyOption({
    key: 'targetProp',
    label: () => t('views.bullet.target_prop'),
    placeholder: () => t('views.bullet.target_placeholder'),
    description: 'The property for the target mark.',
  }),
  propertyOption({
    key: 'rangeLowProp',
    label: () => t('views.bullet.range_low_prop'),
    placeholder: () => t('views.bullet.range_low_placeholder'),
    description: 'The property for the upper limit of the low range.',
  }),
  propertyOption({
    key: 'rangeMidProp',
    label: () => t('views.bullet.range_mid_prop'),
    placeholder: () => t('views.bullet.range_mid_placeholder'),
    description: 'The property for the upper limit of the middle range.',
  }),
  propertyOption({
    key: 'rangeHighProp',
    label: () => t('views.bullet.range_high_prop'),
    placeholder: () => t('views.bullet.range_high_placeholder'),
    description: 'The property for the upper limit of the high range.',
  }),
  ...LEGEND_AND_STYLE_OPTIONS,
  ...AXIS_OPTIONS,
  FLIP_AXIS,
]

export const CANDLESTICK_OPTIONS = [
  ...HOST_OPTIONS,
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.candlestick.x_axis_prop'),
    placeholder: () => t('views.candlestick.x_axis_placeholder'),
    description: 'The date property of each candle.',
    required: true,
  }),
  propertyOption({
    key: 'openProp',
    label: () => t('views.candlestick.open_prop'),
    placeholder: () => t('views.candlestick.open_placeholder'),
    description: 'The property for the first price of the period.',
    required: true,
  }),
  propertyOption({
    key: 'closeProp',
    label: () => t('views.candlestick.close_prop'),
    placeholder: () => t('views.candlestick.close_placeholder'),
    description: 'The property for the last price of the period.',
    required: true,
  }),
  propertyOption({
    key: 'lowProp',
    label: () => t('views.candlestick.low_prop'),
    placeholder: () => t('views.candlestick.low_placeholder'),
    description: 'The property for the lowest price of the period.',
    required: true,
  }),
  propertyOption({
    key: 'highProp',
    label: () => t('views.candlestick.high_prop'),
    placeholder: () => t('views.candlestick.high_placeholder'),
    description: 'The property for the highest price of the period.',
    required: true,
  }),
  ...TEXT_OPTIONS,
  ...AXIS_OPTIONS,
]

export const HEATMAP_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.common.x_axis_prop'),
    placeholder: () => t('views.heatmap.x_axis_placeholder'),
    description: 'The property for the columns.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.common.y_axis_prop'),
    placeholder: () => t('views.heatmap.y_axis_placeholder'),
    description: 'The property for the rows.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.heatmap.value_prop'),
    placeholder: () => t('views.heatmap.value_prop_placeholder'),
    description: 'The property for the color of each cell.',
    required: true,
  }),
  ...STYLE_OPTIONS,
  ...AXIS_OPTIONS,
  ...VISUAL_MAP_OPTIONS,
]

export const GANTT_OPTIONS = [
  propertyOption({
    key: 'taskProp',
    label: () => t('views.gantt.task_prop'),
    placeholder: () => t('views.gantt.task_prop_placeholder'),
    description: 'The property for the name of each task.',
    required: true,
  }),
  propertyOption({
    key: 'startProp',
    label: () => t('views.gantt.start_prop'),
    placeholder: () => t('views.gantt.start_prop_placeholder'),
    description: 'The date property for the start of each task.',
    required: true,
  }),
  propertyOption({
    key: 'endProp',
    label: () => t('views.gantt.end_prop'),
    placeholder: () => t('views.gantt.end_prop_placeholder'),
    description: 'The date property for the end of each task.',
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.gantt.group_prop'),
    placeholder: () => t('views.gantt.group_prop_placeholder'),
    description: 'The property that gives each group of tasks a color.',
  }),
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  X_AXIS_FORMAT,
]

export const LINES_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.lines.start_x_prop'),
    placeholder: () => t('views.lines.start_x_prop_placeholder'),
    description: 'The number property for the x position of the start.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.lines.start_y_prop'),
    placeholder: () => t('views.lines.start_y_prop_placeholder'),
    description: 'The number property for the y position of the start.',
    required: true,
  }),
  propertyOption({
    key: 'end_x_prop',
    label: () => t('views.lines.end_x_prop'),
    placeholder: () => t('views.lines.end_x_prop_placeholder'),
    description: 'The number property for the x position of the end.',
    required: true,
  }),
  propertyOption({
    key: 'end_y_prop',
    label: () => t('views.lines.end_y_prop'),
    placeholder: () => t('views.lines.end_y_prop_placeholder'),
    description: 'The number property for the y position of the end.',
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.lines.series_prop'),
    placeholder: () => t('views.lines.series_prop_placeholder'),
    description: 'The property that divides the lines into series.',
  }),
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  X_AXIS_LABEL,
  Y_AXIS_LABEL,
  X_AXIS_FORMAT,
  Y_AXIS_FORMAT,
]
