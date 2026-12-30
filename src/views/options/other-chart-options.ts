// The options of the charts that do not have an x-axis and a y-axis.
import { z } from 'zod'
import { t } from '../../lang/text'
import {
  FLIP_AXIS,
  HOST_OPTIONS,
  LEGEND_OPTIONS,
  SERIES_PROPERTY,
  STYLE_OPTIONS,
  TEXT_OPTIONS,
  VISUAL_MAP_OPTIONS,
  X_AXIS_LABEL,
  X_AXIS_PROPERTY,
  Y_AXIS_LABEL,
  Y_AXIS_PROPERTY,
} from './common-options'
import {
  choiceOption,
  numberOption,
  propertyOption,
  sizeOption,
  textOption,
  toggleOption,
} from './view-option'

const CATEGORY_CHART_OPTIONS = [
  X_AXIS_PROPERTY,
  Y_AXIS_PROPERTY,
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
]

const RING_OPTIONS = [
  sizeOption({
    key: 'innerRadius',
    label: () => t('views.pie.inner_radius'),
    placeholder: () => t('views.pie.radius_placeholder'),
    description:
      'The radius of the hole, in pixels or as a percentage of half the width or height of the chart.',
  }),
  sizeOption({
    key: 'outerRadius',
    label: () => t('views.pie.outer_radius'),
    placeholder: () => t('views.pie.radius_placeholder'),
    description:
      'The radius of the chart, in pixels or as a percentage of half the width or height of the chart.',
  }),
  numberOption({
    key: 'padAngle',
    label: () => t('views.pie.pad_angle'),
    description: 'The space between the slices, in degrees.',
    minimum: 0,
  }),
  numberOption({
    key: 'borderRadius',
    label: () => t('views.pie.border_radius'),
    description: 'The radius of the slice corners, in pixels.',
    minimum: 0,
  }),
]

export const PIE_OPTIONS = [
  ...CATEGORY_CHART_OPTIONS,
  toggleOption({
    key: 'donut',
    label: () => t('views.pie.donut'),
    description: 'Makes a hole in the center.',
    default: false,
  }),
  ...RING_OPTIONS,
]

export const ROSE_TYPE = choiceOption({
  key: 'roseType',
  label: () => t('views.rose.rose_type'),
  description:
    'The value "radius" changes the angle and the radius of each slice. The value "area" changes only the radius.',
  choices: {
    radius: () => t('views.rose.radius'),
    area: () => t('views.rose.area'),
  },
})

export const ROSE_OPTIONS = [...CATEGORY_CHART_OPTIONS, ROSE_TYPE, ...RING_OPTIONS]

export const FUNNEL_SORT = choiceOption({
  key: 'sort',
  label: () => t('views.funnel.sort'),
  description: 'The order of the stages, by value. The value "none" keeps the order of the notes.',
  default: 'descending',
  choices: {
    descending: () => t('views.funnel.descending'),
    ascending: () => t('views.funnel.ascending'),
    none: () => t('views.funnel.none'),
  },
})

export const FUNNEL_ALIGN = choiceOption({
  key: 'funnelAlign',
  label: () => t('views.funnel.align'),
  description: 'The horizontal position of the stages.',
  default: 'center',
  choices: {
    left: () => t('views.common.legend_position_options.left'),
    center: () => t('views.funnel.center'),
    right: () => t('views.common.legend_position_options.right'),
  },
})

export const FUNNEL_OPTIONS = [
  ...CATEGORY_CHART_OPTIONS,
  FUNNEL_SORT,
  FUNNEL_ALIGN,
  numberOption({
    key: 'gap',
    label: () => t('views.funnel.gap'),
    description: 'The space between the stages, in pixels.',
    minimum: 0,
  }),
  numberOption({
    key: 'borderRadius',
    label: () => t('views.pie.border_radius'),
    description: 'The radius of the stage corners, in pixels.',
    minimum: 0,
  }),
]

export const RADAR_SHAPE = choiceOption({
  key: 'shape',
  label: () => t('views.radar.shape'),
  description: 'The shape of the grid.',
  default: 'polygon',
  choices: {
    polygon: () => t('views.radar.polygon'),
    circle: () => t('views.radar.circle'),
  },
})

export const RADAR_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.radar.indicator_prop'),
    placeholder: () => t('views.radar.indicator_prop_placeholder'),
    description:
      'The property for the name of each axis. With "metricProps", it is the name of each shape.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.common.y_axis_prop'),
    placeholder: () => t('views.common.y_axis_prop_placeholder'),
    description: 'The property for the value on each axis. "metricProps" can replace it.',
  }),
  SERIES_PROPERTY,
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  textOption({
    key: 'metricProps',
    label: () => t('views.radar.metric_props'),
    placeholder: () => t('views.radar.metric_props_placeholder'),
    description:
      'Property IDs with commas between them. Each property is one axis, and each note is one shape.',
    examples: ['note.Strength,note.Agility,note.Wisdom'],
  }),
  RADAR_SHAPE,
  toggleOption({
    key: 'areaStyle',
    label: () => t('views.radar.fill_area'),
    description: 'Fills each shape with its color.',
    default: false,
  }),
  numberOption({
    key: 'areaOpacity',
    label: () => t('views.radar.area_opacity'),
    placeholder: () => t('views.common.opacity_placeholder'),
    description: 'The opacity of the fill, from 0 to 1.',
    minimum: 0,
    maximum: 1,
  }),
]

export const GAUGE_AGGREGATION = choiceOption({
  key: 'aggregation',
  label: () => t('views.gauge.aggregation'),
  description: 'How the chart calculates one value from all notes.',
  default: 'sum',
  choices: {
    sum: () => t('views.gauge.aggregation_options.sum'),
    avg: () => t('views.gauge.aggregation_options.avg'),
    min: () => t('views.gauge.aggregation_options.min'),
    max: () => t('views.gauge.aggregation_options.max'),
    last: () => t('views.gauge.aggregation_options.last'),
  },
})

export const GAUGE_OPTIONS = [
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.gauge.value_prop'),
    placeholder: () => t('views.gauge.value_prop_placeholder'),
    description: 'The number property for the value of the gauge.',
    required: true,
  }),
  GAUGE_AGGREGATION,
  numberOption({
    key: 'minVal',
    label: () => t('views.gauge.min_value'),
    placeholder: () => '0',
    description: 'The value at the start of the scale.',
    default: 0,
  }),
  numberOption({
    key: 'maxVal',
    label: () => t('views.gauge.max_value'),
    placeholder: () => '100',
    description: 'The value at the end of the scale.',
    default: 100,
  }),
  textOption({
    key: 'colorBands',
    label: () => t('views.gauge.color_bands'),
    placeholder: () => t('views.gauge.color_bands_placeholder'),
    description:
      'Pairs of an upper limit and a color, with commas between them. The limits use the scale of the gauge.',
    examples: ['30:#67e0e3,70:#37a2da,100:#fd666d'],
  }),
  ...STYLE_OPTIONS,
]

export const SANKEY_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.common.x_axis_prop'),
    placeholder: () => t('views.common.x_axis_prop_placeholder'),
    description: 'The property for the start of each flow.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.common.y_axis_prop'),
    placeholder: () => t('views.common.y_axis_prop_placeholder'),
    description: 'The property for the end of each flow.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.sankey.value_prop'),
    placeholder: () => t('views.sankey.value_placeholder'),
    description: 'The property for the size of each flow. The default is the number of notes.',
  }),
  ...STYLE_OPTIONS,
]

export const CHORD_OPTIONS = [
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  propertyOption({
    key: 'sourceProp',
    label: () => t('views.chord.source_prop'),
    placeholder: () => t('views.chord.source_placeholder'),
    description: 'The property for the start of each flow.',
    required: true,
  }),
  propertyOption({
    key: 'targetProp',
    label: () => t('views.chord.target_prop'),
    placeholder: () => t('views.chord.target_placeholder'),
    description: 'The property for the end of each flow.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.chord.value_prop'),
    placeholder: () => t('views.chord.value_placeholder'),
    description: 'The property for the size of each flow. The default is the number of notes.',
  }),
]

export const GRAPH_OPTIONS = [
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  propertyOption({
    key: 'sourceProp',
    label: () => t('views.graph.source_prop'),
    placeholder: () => t('views.graph.source_placeholder'),
    description: 'The property for the node at the start of each link.',
    required: true,
  }),
  propertyOption({
    key: 'targetProp',
    label: () => t('views.graph.target_prop'),
    placeholder: () => t('views.graph.target_placeholder'),
    description: 'The property for the node at the end of each link.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.graph.value_prop'),
    placeholder: () => t('views.graph.value_placeholder'),
    description: 'The property for the weight of each link.',
  }),
  propertyOption({
    key: 'categoryProp',
    label: () => t('views.graph.category_prop'),
    placeholder: () => t('views.graph.category_placeholder'),
    description: 'The property that gives each group of nodes a color.',
  }),
]

const PATH_DESCRIPTION = 'The property for the path of each item, such as "Work/Project/Task".'

export const TREEMAP_OPTIONS = [
  ...HOST_OPTIONS,
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.treemap.path_prop'),
    placeholder: () => t('views.treemap.path_placeholder'),
    description: PATH_DESCRIPTION,
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.treemap.value_prop'),
    placeholder: () => t('views.treemap.value_prop_placeholder'),
    description: 'The property for the area of each item.',
    required: true,
  }),
  ...TEXT_OPTIONS,
]

export const SUNBURST_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.sunburst.path_prop'),
    placeholder: () => t('views.sunburst.path_placeholder'),
    description: PATH_DESCRIPTION,
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.sunburst.value_prop'),
    placeholder: () => t('views.sunburst.value_placeholder'),
    description: 'The property for the angle of each item.',
  }),
  ...STYLE_OPTIONS,
]

export const TREE_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.tree.path_prop'),
    placeholder: () => t('views.tree.path_placeholder'),
    description: PATH_DESCRIPTION,
    required: true,
  }),
  ...STYLE_OPTIONS,
]

export const THEME_RIVER_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.theme_river.date_prop'),
    placeholder: () => t('views.theme_river.date_placeholder'),
    description: 'The date property for the position on the time axis.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.theme_river.value_prop'),
    placeholder: () => t('views.theme_river.value_placeholder'),
    description: 'The property for the width of the stream.',
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.theme_river.theme_prop'),
    placeholder: () => t('views.theme_river.theme_placeholder'),
    description: 'The property that divides the notes into streams.',
  }),
  ...LEGEND_OPTIONS,
  FLIP_AXIS,
  ...HOST_OPTIONS,
  ...TEXT_OPTIONS,
]

export const CALENDAR_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.calendar.date_prop'),
    placeholder: () => t('views.calendar.date_placeholder'),
    description: 'The date property that selects the day.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.calendar.value_prop'),
    placeholder: () => t('views.calendar.value_placeholder'),
    description: 'The property for the color of each day.',
  }),
  ...STYLE_OPTIONS,
  ...VISUAL_MAP_OPTIONS,
]

export const PARALLEL_LAYOUT = choiceOption({
  key: 'layout',
  label: () => t('views.parallel.layout'),
  description: 'The direction in which the axes follow each other.',
  default: 'horizontal',
  choices: {
    horizontal: () => t('views.common.legend_orient_options.horizontal'),
    vertical: () => t('views.common.legend_orient_options.vertical'),
  },
})

export const PARALLEL_OPTIONS = [
  textOption({
    key: 'xProp',
    label: () => t('views.parallel.dimensions'),
    placeholder: () => t('views.parallel.dimensions_placeholder'),
    description: 'Property IDs with commas between them. Each property is one axis.',
    examples: ['note.Price,note.Rating,note.Volume'],
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.parallel.series_prop'),
    placeholder: () => t('views.parallel.series_placeholder'),
    description: 'The property that divides the lines into series.',
  }),
  toggleOption({
    key: 'smooth',
    label: () => t('views.line.smooth'),
    description: 'Draws curves between the axes, not straight lines.',
    default: false,
  }),
  PARALLEL_LAYOUT,
  numberOption({
    key: 'lineWidth',
    label: () => t('views.parallel.line_width'),
    description: 'The width of the lines, in pixels.',
    minimum: 0,
  }),
  numberOption({
    key: 'lineOpacity',
    label: () => t('views.parallel.line_opacity'),
    placeholder: () => t('views.common.opacity_placeholder'),
    description: 'The opacity of the lines, from 0 to 1.',
    minimum: 0,
    maximum: 1,
  }),
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
]

const POLAR_STACK = toggleOption({
  key: 'stack',
  label: () => t('views.polar.stack'),
  description: 'Puts the series on top of each other.',
  default: false,
})

export const RADIAL_BAR_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.radial_bar.category_prop'),
    placeholder: () => t('views.radial_bar.category_placeholder'),
    description: 'The property for the category of each bar.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.radial_bar.value_prop'),
    placeholder: () => t('views.radial_bar.value_placeholder'),
    description: 'The property for the length of each bar.',
    required: true,
  }),
  SERIES_PROPERTY,
  POLAR_STACK,
  FLIP_AXIS,
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
]

export const POLAR_LINE_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.polar.angle_prop'),
    description: 'The property for the angle of each point.',
    required: true,
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.polar.radius_prop'),
    description: 'The property for the distance of each point from the center.',
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.polar.series_prop'),
    description: 'The property that divides the notes into lines.',
  }),
  toggleOption({
    key: 'smooth',
    label: () => t('views.polar.smooth'),
    description: 'Draws curves between the points, not straight lines.',
    default: false,
  }),
  toggleOption({
    key: 'areaStyle',
    label: () => t('views.polar.area_style'),
    description: 'Fills the area inside each line.',
    default: false,
  }),
  POLAR_STACK,
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  X_AXIS_LABEL,
  Y_AXIS_LABEL,
]

export const POLAR_SCATTER_OPTIONS = [
  propertyOption({
    key: 'xAxisProp',
    label: () => t('views.polar.angle_prop'),
    description: 'The property for the angle of each point.',
    required: true,
  }),
  propertyOption({
    key: 'yAxisProp',
    label: () => t('views.polar.radius_prop'),
    description: 'The property for the distance of each point from the center.',
    required: true,
  }),
  propertyOption({
    key: 'seriesProp',
    label: () => t('views.polar.series_prop'),
    description: 'The property that divides the points into series.',
  }),
  propertyOption({
    key: 'sizeProp',
    label: () => t('views.polar.size_prop'),
    description: 'The property for the size of each point.',
  }),
  ...LEGEND_OPTIONS,
  ...VISUAL_MAP_OPTIONS,
  ...STYLE_OPTIONS,
]

export const MAP_OPTIONS = [
  textOption({
    key: 'mapFile',
    label: () => t('views.map.map_file'),
    placeholder: () => t('views.map.map_file_placeholder'),
    description: 'The vault path of a GeoJSON or SVG file.',
    examples: ['Maps/USA.json'],
    required: true,
  }),
  propertyOption({
    key: 'regionProp',
    label: () => t('views.map.region_prop'),
    placeholder: () => t('views.map.region_placeholder'),
    description: 'The property that contains the region name of the map file.',
  }),
  propertyOption({
    key: 'valueProp',
    label: () => t('views.map.value_prop'),
    placeholder: () => t('views.map.value_placeholder'),
    description: 'The property for the color of each region.',
  }),
  ...LEGEND_OPTIONS,
  ...STYLE_OPTIONS,
  ...VISUAL_MAP_OPTIONS,
]

export const ECHARTS_VIEW_OPTIONS = [
  {
    ...textOption({
      key: 'echartsOption',
      label: () => t('views.echarts.option_label'),
      placeholder: () => t('views.echarts.option_placeholder'),
      description: '',
    }),
    schema: z.union([z.string(), z.record(z.string(), z.unknown())]).meta({
      description:
        'The complete ECharts options, as an object or as YAML text. The dataset "bases" contains the notes.',
      examples: [{ dataset: { id: 'bases' }, series: [{ type: 'bar' }] }],
    }),
  },
  ...HOST_OPTIONS,
]
