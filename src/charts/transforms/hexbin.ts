import * as R from 'remeda'
import type { Point } from './regression'

export interface HexagonCell {
  readonly center: Point
  readonly count: number
}

interface HexagonSize {
  readonly width: number
  readonly height: number
}

function toNearestCenter([x, y]: Point, { width, height }: HexagonSize): Point {
  // The rows overlap by one quarter of the height, and each second row moves by half a cell.
  const rowHeight = height * 0.75
  const row = Math.floor(y / rowHeight)
  const candidates = [row, row + 1].map((candidate): Point => {
    const offset = candidate % 2 === 0 ? 0 : 0.5
    return [(Math.round(x / width - offset) + offset) * width, candidate * rowHeight]
  })
  // In a regular hexagon, the ratio of the width to the height is the square root of 3 to 2.
  const [nearest = [x, y] as const] = R.sortBy(
    candidates,
    ([centerX, centerY]): number =>
      3 * ((x - centerX) / width) ** 2 + 4 * ((y - centerY) / height) ** 2,
  )
  return nearest
}

/** Counts the points in each cell of a hexagon grid. */
export function toHexagons(points: readonly Point[], size: HexagonSize): readonly HexagonCell[] {
  return R.pipe(
    points,
    R.map((point): Point => toNearestCenter(point, size)),
    R.groupBy(([x, y]): string => `${x},${y}`),
    R.values(),
    R.map((cell): HexagonCell => ({ center: cell[0], count: cell.length })),
  )
}
