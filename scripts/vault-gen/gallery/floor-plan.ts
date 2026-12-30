export interface FloorArea {
  readonly name: string
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly radius?: number
}

/** Makes an SVG file. A chart can color each area by its name. */
export function toFloorPlan(
  size: { readonly width: number; readonly height: number },
  areas: readonly FloorArea[],
  decoration = '',
): string {
  const shapes = areas.map(
    ({ name, x, y, width, height, radius = 0 }) =>
      `  <rect name="${name}" x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="#d5d8dc" stroke="#6b7280" stroke-width="1"/>`,
  )
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.width} ${size.height}" width="${size.width}" height="${size.height}">`,
    ...(decoration === '' ? [] : [`  ${decoration}`]),
    ...shapes,
    '</svg>',
    '',
  ].join('\n')
}

const ROOM_PLAN_SIZE = { width: 640, height: 400 }

export const ROOMS: readonly FloorArea[] = [
  { name: 'Kitchen', x: 20, y: 20, width: 190, height: 150 },
  { name: 'Living room', x: 210, y: 20, width: 260, height: 210 },
  { name: 'Office', x: 470, y: 20, width: 150, height: 150 },
  { name: 'Bathroom', x: 470, y: 170, width: 150, height: 100 },
  { name: 'Hall', x: 20, y: 170, width: 190, height: 60 },
  { name: 'Bedroom', x: 20, y: 230, width: 230, height: 150 },
  { name: 'Guest room', x: 250, y: 230, width: 220, height: 150 },
  { name: 'Laundry', x: 470, y: 270, width: 150, height: 110 },
]

export const ROOM_PLAN = toFloorPlan(ROOM_PLAN_SIZE, ROOMS)
