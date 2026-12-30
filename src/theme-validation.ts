import { z } from 'zod'
import { jsonParsed } from './json-parsing'

// ECharts theme validation schema
// ECharts themes can be any JSON object, but we want to ensure it's at least an object (not null, string, etc.)
// We could add more specific checks if needed, but for now, just object is safe.
export const themeSchema = jsonParsed(z.object({}).loose())

export const parseTheme = (json: string): object | null => {
  const result = themeSchema.safeParse(json)
  return result.success ? result.data : null
}

export const validateTheme = (json: string): boolean => {
  return parseTheme(json) !== null
}

const paletteThemeSchema = z.object({
  color: z.tuple([z.string()], z.unknown()),
  visualMap: z.object({}).loose().optional(),
})

/**
 * Most ECharts themes do not set the color of a visual map without a color range, such as a
 * bubble size scale. ECharts then uses its default blue, so use the first palette color.
 */
export const withSizeScaleColor = (theme: object): object => {
  const result = paletteThemeSchema.safeParse(theme)
  return result.success
    ? {
        ...theme,
        visualMap: { contentColor: result.data.color[0], ...result.data.visualMap },
      }
    : theme
}
