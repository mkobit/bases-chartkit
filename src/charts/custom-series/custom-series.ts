import type { CustomSeriesOption } from 'echarts'
import { z } from 'zod'
import { safeToString } from '../transformers/bases-values'

type RenderItem = NonNullable<CustomSeriesOption['renderItem']>
type RenderApi = Readonly<Parameters<RenderItem>[1]>
type Position = readonly [x: number, y: number]
type Range = readonly [from: number, to: number]

// The part of the ECharts parameters that the renderers use.
interface RenderParams {
  readonly encode: Readonly<Record<string, readonly number[]>>
  readonly itemPayload: unknown
  readonly coordSys: unknown
}

const LABEL_PADDING = 6
const MIN_LABEL_WIDTH = 24
const LINE_WIDTH = 1.5

const fillSettings = z.object({
  opacity: z.number().min(0).max(1).default(1).describe('The opacity of the shape, from 0 to 1.'),
})
const errorBarSettings = z.object({
  capWidth: z.number().min(0).default(12).describe('The width of the caps, in pixels.'),
})
const bandSettings = z.object({
  bandWidth: z
    .number()
    .min(0)
    .max(1)
    .default(0.7)
    .describe('The part of the category width that the block uses, from 0 to 1.'),
  radius: z.number().min(0).default(2).describe('The radius of the corners, in pixels.'),
})
const ohlcSettings = z.object({
  tickWidth: z
    .number()
    .min(0)
    .default(6)
    .describe('The width of the open and close marks, in pixels.'),
  upColor: z.string().optional(),
  downColor: z.string().optional(),
})
const arrowSettings = z.object({
  size: z.number().positive().default(20).describe('The length of the arrow, in pixels.'),
})
const hexagonSettings = z.object({ width: z.number().positive(), height: z.number().positive() })

const polarSchema = z.object({ cx: z.number(), cy: z.number() })

// Outlines for a shape with a size of 1 and its center at (0, 0).
const ARROW_OUTLINE: readonly Position[] = [
  [0, -0.5],
  [0.3, 0.5],
  [0, 0.28],
  [-0.3, 0.5],
]
const HEXAGON_OUTLINE: readonly Position[] = [
  [0, -0.5],
  [0.5, -0.25],
  [0.5, 0.25],
  [0, 0.5],
  [-0.5, 0.25],
  [-0.5, -0.25],
]

const AXES = ['x', 'y'] as const
type Axis = (typeof AXES)[number]

/** Reads the numbers of an `encode` channel. A category is its position on the axis. */
function readChannel(params: RenderParams, api: RenderApi, channel: string): readonly number[] {
  return (params.encode[channel] ?? []).map((dimension): number => {
    const value = api.value(dimension)
    return value === null ? NaN : Number(value)
  })
}

function isCategory(params: RenderParams, api: RenderApi, channel: string): boolean {
  const [dimension] = params.encode[channel] ?? []
  return dimension !== undefined && typeof api.ordinalRawValue(dimension) === 'string'
}

function toPosition(api: RenderApi, x: number, y: number): Position {
  const [left = NaN, top = NaN] = api.coord([x, y])
  return [left, top]
}

/** Returns the pixel size of a distance on each axis. On a category axis, it is the category width. */
function toSize(api: RenderApi, distance: Position): Position {
  const size = api.size?.([...distance])
  const [first = 0, second = 0] = Array.isArray(size) ? size : [size, size]
  return [first, second]
}

function toRange(from: number, to: number): Range | null {
  return Number.isFinite(from) && Number.isFinite(to)
    ? [Math.min(from, to), Math.max(from, to)]
    : null
}

/**
 * Returns the pixels that a shape covers on one axis. Two properties give the
 * start and the end. One property gives a band in the middle of its category,
 * or a range from zero.
 */
function toPixelRange(
  params: RenderParams,
  api: RenderApi,
  axis: Axis,
  bandWidth: number,
): Range | null {
  const [first = NaN, second] = readChannel(params, api, axis)
  const index = AXES.indexOf(axis)
  const toPixel = (value: number): number =>
    (axis === 'x' ? toPosition(api, value, 0) : toPosition(api, 0, value))[index] ?? NaN
  const halfBand = ((toSize(api, [1, 1])[index] ?? 0) * bandWidth) / 2
  return second === undefined && isCategory(params, api, axis)
    ? toRange(toPixel(first) - halfBand, toPixel(first) + halfBand)
    : toRange(toPixel(first), toPixel(second ?? 0))
}

function toColor(api: RenderApi): string {
  const color = api.visual('color')
  return typeof color === 'string' ? color : 'currentColor'
}

function toFill(params: RenderParams, api: RenderApi) {
  return { fill: toColor(api), ...fillSettings.parse(params.itemPayload) }
}

function toLines(positions: readonly (readonly [from: Position, to: Position])[], stroke: string) {
  return {
    type: 'group' as const,
    children: positions.map(([[x1, y1], [x2, y2]]) => ({
      type: 'line' as const,
      shape: { x1, y1, x2, y2 },
      style: { stroke, lineWidth: LINE_WIDTH },
    })),
  }
}

/** Draws a line from the low value to the high value, with a cap at each end. */
const errorBar: RenderItem = (params, api) => {
  const { capWidth } = errorBarSettings.parse(params.itemPayload)
  const xValues = readChannel(params, api, 'x')
  const yValues = readChannel(params, api, 'y')
  const from = toPosition(api, xValues[0] ?? NaN, yValues[0] ?? NaN)
  const to = toPosition(api, xValues.at(-1) ?? NaN, yValues.at(-1) ?? NaN)
  const [capX, capY] = xValues.length > 1 ? [0, capWidth / 2] : [capWidth / 2, 0]
  const toCap = ([x, y]: Position): readonly [Position, Position] => [
    [x - capX, y - capY],
    [x + capX, y + capY],
  ]
  return [...from, ...to].every(Number.isFinite)
    ? toLines([[from, to], toCap(from), toCap(to)], toColor(api))
    : null
}

// ECharts does not give the `label` channel to a renderer, so the channel is `text`.
function toLabel(params: RenderParams, api: RenderApi): string {
  return (params.encode['text'] ?? [])
    .map((dimension): string => safeToString(api.ordinalRawValue(dimension)))
    .join(' ')
}

function toRect(
  params: RenderParams,
  api: RenderApi,
  [x, right]: Range,
  [y, bottom]: Range,
  radius: number,
) {
  const width = right - x
  const text = width < MIN_LABEL_WIDTH ? '' : toLabel(params, api)
  return {
    type: 'rect' as const,
    shape: { x, y, width, height: bottom - y, r: radius },
    style: toFill(params, api),
    textContent: {
      type: 'text' as const,
      style: {
        text,
        width: width - LABEL_PADDING,
        overflow: 'truncate' as const,
        ellipsis: '…',
      },
    },
    textConfig: { position: 'inside' as const },
  }
}

/** Draws a rectangle, and the `text` properties inside it if there is sufficient space. */
const rect: RenderItem = (params, api) => {
  const { bandWidth, radius } = bandSettings.parse(params.itemPayload)
  const xRange = toPixelRange(params, api, 'x', bandWidth)
  const yRange = toPixelRange(params, api, 'y', bandWidth)
  return xRange === null || yRange === null ? null : toRect(params, api, xRange, yRange, radius)
}
/** Draws a price bar: the left tick is the open price and the right tick is the close price. */
const ohlc: RenderItem = (params, api) => {
  const { tickWidth, upColor, downColor } = ohlcSettings.parse(params.itemPayload)
  const [xValue = NaN] = readChannel(params, api, 'x')
  const prices = readChannel(params, api, 'y')
  const [open = NaN, close = NaN] = prices
  const [openAt, closeAt, lowAt, highAt] = prices.map((price): Position =>
    toPosition(api, xValue, price),
  )
  return openAt && closeAt && lowAt && highAt && prices.every(Number.isFinite)
    ? toLines(
        [
          [lowAt, highAt],
          [openAt, [openAt[0] - tickWidth, openAt[1]]],
          [closeAt, [closeAt[0] + tickWidth, closeAt[1]]],
        ],
        (close < open ? downColor : upColor) ?? toColor(api),
      )
    : null
}

/** Draws one cell of a grid on polar axes. */
const sector: RenderItem = (params, api) => {
  const { cx, cy } = polarSchema.parse(params.coordSys)
  const [radiusValue = NaN] = readChannel(params, api, 'radius')
  const [angleValue = NaN] = readChannel(params, api, 'angle')
  const [, , radius = NaN, angle = NaN] = api.coord([radiusValue, angleValue])
  const [radiusSize, angleSize] = toSize(api, [1, 1])
  return Number.isFinite(radius) && Number.isFinite(angle)
    ? {
        type: 'sector',
        shape: {
          cx,
          cy,
          r0: radius - radiusSize / 2,
          r: radius + radiusSize / 2,
          // The angle axis turns in the opposite direction of the canvas.
          startAngle: -(angle + angleSize / 2),
          endAngle: -(angle - angleSize / 2),
        },
        style: toFill(params, api),
      }
    : null
}

function toPolygon(
  params: RenderParams,
  api: RenderApi,
  center: Position,
  offsets: readonly Position[],
) {
  return center.every(Number.isFinite)
    ? {
        type: 'polygon' as const,
        shape: { points: offsets.map(([dx, dy]) => [center[0] + dx, center[1] + dy]) },
        style: toFill(params, api),
      }
    : null
}

/** Draws an arrow that points in the direction of `angle`: 0 is up and 90 is to the right. */
const arrow: RenderItem = (params, api) => {
  const { size } = arrowSettings.parse(params.itemPayload)
  const [xValue = NaN] = readChannel(params, api, 'x')
  const [yValue = NaN] = readChannel(params, api, 'y')
  const [degrees = NaN] = readChannel(params, api, 'angle')
  const radians = (degrees * Math.PI) / 180
  return Number.isFinite(degrees)
    ? toPolygon(
        params,
        api,
        toPosition(api, xValue, yValue),
        ARROW_OUTLINE.map(([x, y]): Position => [
          size * (x * Math.cos(radians) - y * Math.sin(radians)),
          size * (x * Math.sin(radians) + y * Math.cos(radians)),
        ]),
      )
    : null
}

/** Draws one cell of the `chartkit:hexbin` transform. */
const hexagon: RenderItem = (params, api) => {
  const { width, height } = hexagonSettings.parse(params.itemPayload)
  const [xValue = NaN] = readChannel(params, api, 'x')
  const [yValue = NaN] = readChannel(params, api, 'y')
  const [pixelWidth, pixelHeight] = toSize(api, [width, height])
  return toPolygon(
    params,
    api,
    toPosition(api, xValue, yValue),
    HEXAGON_OUTLINE.map(([x, y]): Position => [x * pixelWidth, y * pixelHeight]),
  )
}

/**
 * The renderers for `custom` series. A chart option in a view is text, so it
 * cannot contain a function, but ECharts also accepts a registered name in
 * `renderItem`. The `settings` are the `itemPayload` of the series.
 */
export const CUSTOM_SERIES = [
  { name: 'chartkit:errorBar', renderItem: errorBar, settings: errorBarSettings },
  {
    name: 'chartkit:rect',
    renderItem: rect,
    settings: bandSettings.extend(fillSettings.shape),
  },
  { name: 'chartkit:ohlc', renderItem: ohlc, settings: ohlcSettings },
  { name: 'chartkit:sector', renderItem: sector, settings: fillSettings },
  {
    name: 'chartkit:arrow',
    renderItem: arrow,
    settings: arrowSettings.extend(fillSettings.shape),
  },
  {
    name: 'chartkit:hexagon',
    renderItem: hexagon,
    settings: hexagonSettings.extend(fillSettings.shape),
  },
]
