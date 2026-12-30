import { t } from '../../lang/text'
import { choiceOption, numberOption, propertyOption, textOption, toggleOption } from './view-option'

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

export const LEGEND_OPTIONS = [
  toggleOption({
    key: 'showLegend',
    label: () => t('views.common.show_legend'),
    description: 'Shows the legend.',
  }),
  choiceOption({
    key: 'legendPosition',
    label: () => t('views.common.legend_position'),
    description: 'The side of the chart that has the legend.',
    choices: {
      top: () => t('views.common.legend_position_options.top'),
      bottom: () => t('views.common.legend_position_options.bottom'),
      left: () => t('views.common.legend_position_options.left'),
      right: () => t('views.common.legend_position_options.right'),
    },
  }),
  choiceOption({
    key: 'legendOrient',
    label: () => t('views.common.legend_orient'),
    description: 'The direction of the list of legend items.',
    choices: {
      horizontal: () => t('views.common.legend_orient_options.horizontal'),
      vertical: () => t('views.common.legend_orient_options.vertical'),
    },
  }),
] as const

export const VALUE_FORMAT = textOption({
  key: 'valueFormat',
  label: () => t('views.common.value_format'),
  placeholder: () => t('views.common.value_format_placeholder'),
  description: 'The format of the values in labels and tooltips.',
  examples: ['compact', 'currency:USD', 'duration', 'YYYY-MM-DD'],
})

export const AXIS_OPTIONS = [
  textOption({
    key: 'xAxisLabel',
    label: () => t('views.axis.x_label'),
    placeholder: () => t('views.axis.x_label_placeholder'),
    description: 'The title of the x-axis. The default is the display name of the property.',
  }),
  textOption({
    key: 'yAxisLabel',
    label: () => t('views.axis.y_label'),
    placeholder: () => t('views.axis.y_label_placeholder'),
    description: 'The title of the y-axis. The default is the display name of the property.',
  }),
  textOption({
    key: 'xAxisFormat',
    label: () => t('views.axis.x_format'),
    placeholder: () => t('views.axis.x_format_placeholder'),
    description: 'The format of the labels on the x-axis.',
    examples: ['YYYY-MM-DD', 'duration', 'Q1'],
  }),
  textOption({
    key: 'yAxisFormat',
    label: () => t('views.axis.y_format'),
    placeholder: () => t('views.axis.y_format_placeholder'),
    description: 'The format of the labels on the y-axis.',
    examples: ['currency:USD', 'compact', '%'],
  }),
  numberOption({
    key: 'xAxisLabelRotate',
    label: () => t('views.axis.x_rotate'),
    placeholder: () => t('views.axis.x_rotate_placeholder'),
    description: 'The angle of the labels on the x-axis, in degrees.',
    minimum: -90,
    maximum: 90,
  }),
  toggleOption({
    key: 'flipAxis',
    label: () => t('views.axis.flip'),
    description: 'Exchanges the x-axis and the y-axis.',
  }),
] as const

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
  choiceOption({
    key: 'visualMapOrient',
    label: () => t('views.visual_map.orient'),
    description: 'The direction of the color scale.',
    choices: {
      horizontal: () => t('views.visual_map.orient_options.horizontal'),
      vertical: () => t('views.visual_map.orient_options.vertical'),
    },
  }),
  choiceOption({
    key: 'visualMapType',
    label: () => t('views.visual_map.type'),
    description: 'A continuous color scale, or separate colors for ranges of values.',
    choices: {
      continuous: () => t('views.visual_map.type_options.continuous'),
      piecewise: () => t('views.visual_map.type_options.piecewise'),
    },
  }),
] as const
