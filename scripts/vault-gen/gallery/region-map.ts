import * as R from 'remeda'
import { deriveSubSeed } from '../seed'

type Point = readonly [x: number, y: number]

// The shapes do not use the sampled data, so each seed gives the same map.
function jitter(key: string, size: number): number {
  return ((deriveSubSeed(1, key) % 2001) / 1000 - 1) * size
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

function corner(column: number, row: number, rowCount: number): Point {
  return [
    round(column + jitter(`corner-x:${column},${row}`, 0.22)),
    round(rowCount - row + jitter(`corner-y:${column},${row}`, 0.2)),
  ]
}

// Bends the line between two corners. Regions on both sides of a border call
// this with the corners in the same order, so they share the same points.
function border(from: Point, to: Point): readonly Point[] {
  const key = `${from.join(',')}:${to.join(',')}`
  const bends = R.range(1, 5).map((step): Point => {
    const ratio = step / 5
    return [
      round(from[0] + (to[0] - from[0]) * ratio + jitter(`x:${key}:${step}`, 0.05)),
      round(from[1] + (to[1] - from[1]) * ratio + jitter(`y:${key}:${step}`, 0.05)),
    ]
  })
  return [from, ...bends, to]
}

// A closed ring in the counterclockwise order that GeoJSON uses.
function regionRing(column: number, row: number, rowCount: number): readonly Point[] {
  const northWest = corner(column, row, rowCount)
  const northEast = corner(column + 1, row, rowCount)
  const southWest = corner(column, row + 1, rowCount)
  const southEast = corner(column + 1, row + 1, rowCount)
  return [
    ...border(southWest, southEast).slice(0, -1),
    ...border(northEast, southEast).toReversed().slice(0, -1),
    ...border(northWest, northEast).toReversed().slice(0, -1),
    ...border(northWest, southWest),
  ]
}

/**
 * Makes a GeoJSON file of an invented area. The rows of names go from north to
 * south, and the columns from west to east. The region at column 0 and row 0
 * has its west side near x = 0, and its north side near y = the number of rows.
 */
export function toRegionMap(grid: readonly (readonly string[])[]): string {
  const map = {
    type: 'FeatureCollection',
    features: grid.flatMap((names, row) =>
      names.map((name, column) => ({
        type: 'Feature',
        properties: { name },
        geometry: { type: 'Polygon', coordinates: [regionRing(column, row, grid.length)] },
      })),
    ),
  }
  return `${JSON.stringify(map)}\n`
}
