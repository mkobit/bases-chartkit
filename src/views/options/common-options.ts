import { z } from 'zod'
import { t } from '../../lang/text'
import {
  choiceOption,
  numberOption,
  openChoiceOption,
  propertyOption,
  textOption,
  toggleOption,
} from './view-option'

export const X_AXIS_PROPERTY = propertyOption({
  key: 'xAxisProp',
  label: () => t('views.common.x_axis_prop'),
  placeholder: () => t('views.common.x_axis_prop_placeholder'),
  description: 'The property for the position on the category axis.',
  required: true,
})

export const Y_AXIS_PROPERTY = propertyOption({
  key: 'yAxisProp',
  label: () => t('views.common.y_axis_prop'),
  placeholder: () => t('views.common.y_axis_prop_placeholder'),
  description: 'The property for the value of each item.',
  required: true,
})

export const SERIES_PROPERTY = propertyOption({
  key: 'seriesProp',
  label: () => t('views.common.series_prop'),
  placeholder: () => t('views.common.series_prop_placeholder'),
  description: 'The property that divides the notes into series. Each value gives one series.',
})

export const LEGEND_POSITION = choiceOption({
  key: 'legendPosition',
  label: () => t('views.common.legend_position'),
  description: 'The side of the chart that has the legend.',
  choices: {
    top: () => t('views.common.legend_position_options.top'),
    bottom: () => t('views.common.legend_position_options.bottom'),
    left: () => t('views.common.legend_position_options.left'),
    right: () => t('views.common.legend_position_options.right'),
  },
})

export const LEGEND_ORIENT = choiceOption({
  key: 'legendOrient',
  label: () => t('views.common.legend_orient'),
  description: 'The direction of the list of legend items.',
  choices: {
    horizontal: () => t('views.common.legend_orient_options.horizontal'),
    vertical: () => t('views.common.legend_orient_options.vertical'),
  },
})

export const LEGEND_OPTIONS = [
  toggleOption({
    key: 'showLegend',
    label: () => t('views.common.show_legend'),
    description: 'Shows the legend.',
    default: false,
  }),
  LEGEND_POSITION,
  LEGEND_ORIENT,
] as const

export const VALUE_FORMAT = textOption({
  key: 'valueFormat',
  label: () => t('views.common.value_format'),
  placeholder: () => t('views.common.value_format_placeholder'),
  description: 'The format of the values in labels and tooltips.',
  examples: ['compact', 'currency:USD', 'duration', 'YYYY-MM-DD'],
})

export const X_AXIS_LABEL = textOption({
  key: 'xAxisLabel',
  label: () => t('views.axis.x_label'),
  placeholder: () => t('views.axis.x_label_placeholder'),
  description: 'The title of the x-axis. The default is the display name of the property.',
})

export const Y_AXIS_LABEL = textOption({
  key: 'yAxisLabel',
  label: () => t('views.axis.y_label'),
  placeholder: () => t('views.axis.y_label_placeholder'),
  description: 'The title of the y-axis. The default is the display name of the property.',
})

export const X_AXIS_FORMAT = textOption({
  key: 'xAxisFormat',
  label: () => t('views.axis.x_format'),
  placeholder: () => t('views.axis.x_format_placeholder'),
  description: 'The format of the labels on the x-axis.',
  examples: ['YYYY-MM-DD', 'duration', 'Q1'],
})

export const Y_AXIS_FORMAT = textOption({
  key: 'yAxisFormat',
  label: () => t('views.axis.y_format'),
  placeholder: () => t('views.axis.y_format_placeholder'),
  description: 'The format of the labels on the y-axis.',
  examples: ['currency:USD', 'compact', '%'],
})

export const FLIP_AXIS = toggleOption({
  key: 'flipAxis',
  label: () => t('views.axis.flip'),
  description: 'Exchanges the x-axis and the y-axis.',
  default: false,
})

/** The axis options, without the option that exchanges the axes. */
export const AXIS_OPTIONS = [
  X_AXIS_LABEL,
  Y_AXIS_LABEL,
  X_AXIS_FORMAT,
  Y_AXIS_FORMAT,
  numberOption({
    key: 'xAxisLabelRotate',
    label: () => t('views.axis.x_rotate'),
    placeholder: () => t('views.axis.x_rotate_placeholder'),
    description: 'The angle of the labels on the x-axis, in degrees.',
    minimum: -90,
    maximum: 90,
  }),
] as const

export const VISUAL_MAP_ORIENT = choiceOption({
  key: 'visualMapOrient',
  label: () => t('views.visual_map.orient'),
  description: 'The direction of the color scale.',
  default: 'horizontal',
  choices: {
    horizontal: () => t('views.visual_map.orient_options.horizontal'),
    vertical: () => t('views.visual_map.orient_options.vertical'),
  },
})

export const VISUAL_MAP_TYPE = choiceOption({
  key: 'visualMapType',
  label: () => t('views.visual_map.type'),
  description: 'A continuous color scale, or separate colors for ranges of values.',
  default: 'continuous',
  choices: {
    continuous: () => t('views.visual_map.type_options.continuous'),
    piecewise: () => t('views.visual_map.type_options.piecewise'),
  },
})

export const VISUAL_MAP_OPTIONS = [
  numberOption({
    key: 'visualMapMin',
    label: () => t('views.visual_map.min'),
    placeholder: () => t('views.visual_map.min_placeholder'),
    description: 'The value at the low end of the color scale. The default comes from the data.',
  }),
  numberOption({
    key: 'visualMapMax',
    label: () => t('views.visual_map.max'),
    placeholder: () => t('views.visual_map.max_placeholder'),
    description: 'The value at the high end of the color scale. The default comes from the data.',
  }),
  textOption({
    key: 'visualMapColor',
    label: () => t('views.visual_map.colors'),
    placeholder: () => t('views.visual_map.colors_placeholder'),
    description: 'The colors of the scale from low to high, with commas between them.',
    examples: ['#deebf7,#08519c'],
  }),
  VISUAL_MAP_ORIENT,
  VISUAL_MAP_TYPE,
] as const

/** The panel also lists the custom themes of the plugin settings. */
export const THEME = openChoiceOption({
  key: 'theme',
  label: () => t('views.common.theme'),
  description:
    'The color theme: "default", "dark", or the name of a custom theme from the plugin settings.',
  choices: { default: () => t('views.common.theme_default') },
})

const HEIGHT = textOption({
  key: 'height',
  label: () => t('views.common.height'),
  placeholder: () => t('views.common.height_placeholder'),
  description: 'The height of the chart, as a CSS length.',
  examples: ['400px', '100%', '50vh'],
})

export const HOST_OPTIONS = [THEME, HEIGHT] as const

export const ECHARTS_OPTION = {
  ...textOption({
    key: 'echartsOption',
    label: () => t('views.common.echarts_option'),
    placeholder: () => t('views.common.echarts_option_placeholder'),
    description: '',
  }),
  schema: z.union([z.string(), z.record(z.string(), z.unknown())]).meta({
    description: 'ECharts options that the plugin adds to the chart, as an object or as JSON text.',
    examples: [{ grid: { bottom: 60 } }],
  }),
}

export const TEXT_OPTIONS = [
  textOption({
    key: 'title',
    label: () => t('views.common.title'),
    placeholder: () => t('views.common.title_placeholder'),
    description: 'The title above the chart.',
  }),
  textOption({
    key: 'description',
    label: () => t('views.common.description'),
    placeholder: () => t('views.common.description_placeholder'),
    description: 'The text below the title. Screen readers also read it.',
  }),
  ECHARTS_OPTION,
] as const

/** The options of each preset chart. */
export const STYLE_OPTIONS = [...HOST_OPTIONS, VALUE_FORMAT, ...TEXT_OPTIONS] as const

/** The options of a chart that has the common x, y, and series properties. */
export const SERIES_CHART_OPTIONS = [
  X_AXIS_PROPERTY,
  Y_AXIS_PROPERTY,
  SERIES_PROPERTY,
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
] as const
