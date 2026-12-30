// Review results for gallery examples that have no recipe. Add an entry when
// you review an example. An example with no recipe and no entry is reported as
// `unreviewed`.
export type GalleryDecision = Readonly<{
  status: 'requires-adapter' | 'deferred'
  reason: string
}>

const SERIES_OVERRIDE: GalleryDecision = {
  status: 'deferred',
  reason: 'Needs series options. A `series` override replaces the generated chart data.',
}

const FIRST_BATCH: GalleryDecision = {
  status: 'deferred',
  reason: 'Planned for the first batch in docs/designs/echarts-gallery-coverage.md.',
}

const ECHARTS_GL: GalleryDecision = {
  status: 'deferred',
  reason: 'Needs echarts-gl, which is not a plugin dependency.',
}

export const exampleDecisions: Readonly<Record<string, GalleryDecision>> = {
  'line-marker': SERIES_OVERRIDE,
  'pie-alignTo': SERIES_OVERRIDE,
  'sankey-levels': SERIES_OVERRIDE,
  'graph-label-overlap': SERIES_OVERRIDE,
  'bar-negative2': FIRST_BATCH,
  'bar-y-category-stack': FIRST_BATCH,
  'candlestick-touch': FIRST_BATCH,
  'pie-legend': FIRST_BATCH,
  'map-usa': FIRST_BATCH,
  'geo-svg-map': {
    status: 'requires-adapter',
    reason: 'Registers an SVG map. The map view reads GeoJSON only.',
  },
  'custom-error-bar': {
    status: 'requires-adapter',
    reason: 'Draws with a JavaScript renderItem callback.',
  },
  'matrix-confusion': {
    status: 'requires-adapter',
    reason: 'Draws with a JavaScript renderItem callback.',
  },
  'dataset-link': {
    status: 'requires-adapter',
    reason: 'Updates a linked pie from a JavaScript updateAxisPointer callback.',
  },
  'line-draggable': {
    status: 'requires-adapter',
    reason: 'Moves points with JavaScript drag callbacks.',
  },
}

export const categoryDecisions: Readonly<Record<string, GalleryDecision>> = {
  globe: ECHARTS_GL,
  bar3D: ECHARTS_GL,
  scatter3D: ECHARTS_GL,
  surface: ECHARTS_GL,
  map3D: ECHARTS_GL,
  lines3D: ECHARTS_GL,
  line3D: ECHARTS_GL,
  scatterGL: ECHARTS_GL,
  linesGL: ECHARTS_GL,
  flowGL: ECHARTS_GL,
  graphGL: ECHARTS_GL,
}
