import * as R from 'remeda'
import { DEFAULT_CATEGORICAL_PALETTE } from './transformers/palette'
import { parseTheme, withSizeScaleColor } from '../theme-validation'

export interface ObsidianCssTokens {
  readonly darkMode: boolean
  readonly backgroundPrimary: string
  readonly backgroundSecondary: string
  readonly backgroundModifierBorder: string
  readonly textNormal: string
  readonly textMuted: string
  readonly textFaint: string
  readonly textAccent: string
  readonly interactiveAccent: string
  readonly fontFamily?: string
  readonly palette: readonly string[]
}

export interface StyleResolverTarget {
  readonly ownerDocument?: {
    readonly body?: {
      readonly classList?: {
        readonly contains: (token: string) => boolean
      }
    }
    readonly defaultView?: unknown
    readonly createElement?: (tagName: string) => unknown
  } | null
}

interface CanvasContext2dLike {
  readonly fillStyle: string | object
}

interface CanvasLike {
  readonly getContext?: (contextId: '2d') => CanvasContext2dLike | null
}

function isCanvasLike(el: unknown): el is CanvasLike {
  return (
    typeof el === 'object' &&
    el !== null &&
    'getContext' in el &&
    typeof el.getContext === 'function'
  )
}

function normalizeWithCanvas(ctx: CanvasContext2dLike, color: string): string {
  // Use two sentinels so a genuine black (#000000) isn't confused with an
  // unparsed CSS color string (which leaves fillStyle unchanged).
  Reflect.set(ctx, 'fillStyle', '#000000')
  Reflect.set(ctx, 'fillStyle', color)
  const first = ctx.fillStyle
  return typeof first === 'string' && first !== '#000000'
    ? first
    : (() => {
        Reflect.set(ctx, 'fillStyle', '#ffffff')
        Reflect.set(ctx, 'fillStyle', color)
        const second = ctx.fillStyle
        return typeof second === 'string' && second !== '#ffffff' ? second : color
      })()
}

function createColorNormalizer(doc: {
  readonly createElement?: (tagName: string) => unknown
}): (color: string) => string {
  const canvas = typeof doc.createElement === 'function' ? doc.createElement('canvas') : null
  const ctx = isCanvasLike(canvas) ? (canvas.getContext?.('2d') ?? null) : null
  return !ctx
    ? color => color
    : (color: string): string => (!color ? color : normalizeWithCanvas(ctx, color))
}

interface StyleContextView {
  readonly getComputedStyle: (elt: unknown) => {
    readonly getPropertyValue: (prop: string) => string
  } | null
}

function isStyleContextView(view: unknown): view is StyleContextView {
  return (
    typeof view === 'object' &&
    view !== null &&
    'getComputedStyle' in view &&
    typeof view.getComputedStyle === 'function'
  )
}

interface SplitAreaTheme {
  readonly show: boolean
  readonly areaStyle: { readonly color: readonly string[] }
}

interface AxisTheme {
  readonly axisLine: { readonly lineStyle: { readonly color: string } }
  readonly axisTick: { readonly lineStyle: { readonly color: string } }
  readonly axisLabel: { readonly color: string }
  readonly splitLine: { readonly lineStyle: { readonly color: string } }
  readonly minorSplitLine: {
    readonly lineStyle: { readonly color: string; readonly opacity: number }
  }
  readonly splitArea: SplitAreaTheme
  readonly breakArea: {
    readonly itemStyle: {
      readonly color: string
      readonly borderColor: string
      readonly opacity: number
    }
  }
}

interface MatrixCellTheme {
  readonly label: { readonly color: string }
  readonly itemStyle: { readonly borderColor: string }
}

interface MatrixHeaderTheme extends MatrixCellTheme {
  readonly dividerLineStyle: { readonly color: string }
}

export interface ObsidianEChartsTheme {
  readonly darkMode: boolean
  readonly backgroundColor: string
  readonly color: readonly string[]
  readonly textStyle: {
    readonly color: string
    readonly fontFamily?: string
  }
  readonly title: {
    readonly textStyle: { readonly color: string }
    readonly subtextStyle: { readonly color: string }
  }
  readonly legend: {
    readonly textStyle: { readonly color: string }
    readonly inactiveColor: string
    readonly pageTextStyle: { readonly color: string }
    readonly pageIconColor: string
    readonly pageIconInactiveColor: string
  }
  readonly tooltip: {
    readonly backgroundColor: string
    readonly borderColor: string
    readonly textStyle: { readonly color: string }
  }
  readonly categoryAxis: AxisTheme
  readonly valueAxis: AxisTheme
  readonly timeAxis: AxisTheme
  readonly logAxis: AxisTheme
  readonly grid: {
    readonly borderColor: string
  }
  readonly radar: {
    readonly axisName: { readonly color: string }
    readonly axisLine: { readonly lineStyle: { readonly color: string } }
    readonly splitLine: { readonly lineStyle: { readonly color: string } }
    readonly splitArea: { readonly areaStyle: { readonly color: readonly string[] } }
  }
  readonly matrix: {
    readonly x: MatrixHeaderTheme
    readonly y: MatrixHeaderTheme
    readonly body: MatrixCellTheme
    readonly corner: { readonly label: { readonly color: string } }
    readonly backgroundStyle: { readonly borderColor: string }
  }
  readonly visualMap: {
    readonly textStyle: {
      readonly color: string
    }
    readonly contentColor?: string
    readonly inactiveColor: string
  }
  readonly treemap: {
    readonly breadcrumb: {
      readonly itemStyle: {
        readonly color: string
        readonly textStyle: { readonly color: string }
      }
      readonly emphasis: { readonly itemStyle: { readonly color: string } }
    }
  }
  readonly line: {
    readonly itemStyle: { readonly borderWidth: number }
    readonly lineStyle: { readonly width: number }
    readonly symbolSize: number
    readonly symbol: string
    readonly smooth: boolean
  }
  readonly bar: {
    readonly itemStyle: {
      readonly barBorderWidth: number
      readonly barBorderColor: string
    }
  }
  readonly pie: {
    readonly itemStyle: {
      readonly borderWidth: number
      readonly borderColor: string
    }
  }
  readonly scatter: {
    readonly itemStyle: {
      readonly borderWidth: number
      readonly borderColor: string
    }
  }
  readonly sunburst: {
    readonly itemStyle: { readonly borderColor: string }
  }
  readonly gauge: {
    readonly axisLine: {
      readonly lineStyle: { readonly color: readonly (readonly [number, string])[] }
    }
    readonly axisTick: { readonly lineStyle: { readonly color: string } }
    readonly splitLine: { readonly lineStyle: { readonly color: string } }
    readonly axisLabel: { readonly color: string }
    readonly title: { readonly color: string }
    readonly detail: { readonly color: string }
  }
  readonly tree: {
    readonly lineStyle: { readonly color: string }
  }
}

export const OBSIDIAN_AUTO_THEME_NAME = 'obsidian-auto'

function assembleTokens(
  getProp: (prop: string) => string,
  normalizeColor: (color: string) => string,
  textNormal: string,
  backgroundPrimary: string,
  interactiveAccent: string,
  doc: {
    readonly body?: {
      readonly classList?: { readonly contains: (token: string) => boolean }
    } | null
  },
): ObsidianCssTokens {
  const isDark = doc.body?.classList?.contains('theme-dark') ?? false
  const resolvedTextNormal = normalizeColor(textNormal) || (isDark ? '#dcddde' : '#222222')
  const textMuted = normalizeColor(getProp('--text-muted')) || resolvedTextNormal
  const textFaint = normalizeColor(getProp('--text-faint')) || textMuted
  const resolvedAccent = normalizeColor(interactiveAccent) || '#705dcf'
  const textAccent =
    normalizeColor(getProp('--text-accent')) || resolvedAccent || resolvedTextNormal
  const resolvedBackgroundPrimary =
    normalizeColor(backgroundPrimary) || (isDark ? '#1e1e1e' : '#ffffff')
  const backgroundSecondary =
    normalizeColor(getProp('--background-secondary')) ||
    resolvedBackgroundPrimary ||
    (isDark ? '#202020' : '#f4f4f4')
  const backgroundModifierBorder =
    normalizeColor(getProp('--background-modifier-border')) || textFaint
  const fontFamily = getProp('--font-interface') || getProp('--font-text') || undefined

  const rawColors = [
    resolvedAccent,
    normalizeColor(getProp('--color-blue')),
    normalizeColor(getProp('--color-green')),
    normalizeColor(getProp('--color-yellow')),
    normalizeColor(getProp('--color-orange')),
    normalizeColor(getProp('--color-red')),
    normalizeColor(getProp('--color-purple')),
    normalizeColor(getProp('--color-pink')),
    normalizeColor(getProp('--color-cyan')),
  ]
  const obsidianColors = R.filter(rawColors, (c: string): boolean => c.length > 0)

  const palette = obsidianColors.length >= 3 ? obsidianColors : DEFAULT_CATEGORICAL_PALETTE

  return {
    darkMode: isDark,
    backgroundPrimary: resolvedBackgroundPrimary,
    backgroundSecondary,
    backgroundModifierBorder,
    textNormal: resolvedTextNormal,
    textMuted,
    textFaint,
    textAccent,
    interactiveAccent: resolvedAccent,
    ...(fontFamily ? { fontFamily } : {}),
    palette,
  }
}

function parseTokens(
  computed: { readonly getPropertyValue: (prop: string) => string },
  doc: {
    readonly body?: {
      readonly classList?: { readonly contains: (token: string) => boolean }
    } | null
    readonly createElement?: (tagName: string) => unknown
  },
): ObsidianCssTokens | null {
  const getProp = (prop: string): string => computed.getPropertyValue(prop).trim()

  const textNormal = getProp('--text-normal')
  const backgroundPrimary = getProp('--background-primary')
  const interactiveAccent = getProp('--interactive-accent')

  return !textNormal && !backgroundPrimary && !interactiveAccent
    ? null
    : assembleTokens(
        getProp,
        createColorNormalizer(doc),
        textNormal,
        backgroundPrimary,
        interactiveAccent,
        doc,
      )
}

function extractTokensFromView(
  el: unknown,
  doc: {
    readonly body?: {
      readonly classList?: { readonly contains: (token: string) => boolean }
    } | null
    readonly createElement?: (tagName: string) => unknown
  },
  view: StyleContextView,
): ObsidianCssTokens | null {
  const computed = view.getComputedStyle(el)
  return !computed ? null : parseTokens(computed, doc)
}

/**
 * Extracts Obsidian CSS custom properties from an element or activeDocument.
 * Returns null if key Obsidian CSS properties are absent, indicating that
 * fallback to the default binary light/dark mode is appropriate.
 */
export function extractObsidianCssTokens(
  target?: StyleResolverTarget | Element | null,
): ObsidianCssTokens | null {
  const win = typeof window !== 'undefined' ? window : undefined
  const doc =
    target?.ownerDocument ??
    (typeof activeDocument !== 'undefined' ? activeDocument : win?.document)
  const el = target ?? doc?.body
  const view = doc?.defaultView ?? win

  return !el || !doc || !isStyleContextView(view) ? null : extractTokensFromView(el, doc, view)
}

/**
 * Builds an ECharts theme definition conforming to Obsidian's CSS custom properties.
 */
export function buildEChartsThemeFromObsidian(tokens: ObsidianCssTokens): ObsidianEChartsTheme {
  const {
    darkMode,
    backgroundPrimary,
    backgroundSecondary,
    backgroundModifierBorder,
    textNormal,
    textMuted,
    textFaint,
    fontFamily,
    palette,
  } = tokens

  const textStyle = {
    color: textNormal,
    ...(fontFamily ? { fontFamily } : {}),
  }

  // Without a color, ECharts draws the bands of its light theme.
  const splitAreaStyle = {
    color: [backgroundSecondary, 'transparent'],
  }

  const axisCommon = {
    axisLine: {
      lineStyle: {
        color: backgroundModifierBorder,
      },
    },
    axisTick: {
      lineStyle: {
        color: backgroundModifierBorder,
      },
    },
    axisLabel: {
      color: textMuted,
    },
    splitLine: {
      lineStyle: {
        color: backgroundModifierBorder,
      },
    },
    // Without a color, ECharts draws the nearly white lines of its light theme.
    minorSplitLine: {
      lineStyle: {
        color: backgroundModifierBorder,
        opacity: 0.5,
      },
    },
    splitArea: {
      show: false,
      areaStyle: splitAreaStyle,
    },
    // An axis break looks like a gap in the chart, so it has the color of the
    // note. Without a color, ECharts draws a white area.
    breakArea: {
      itemStyle: {
        color: backgroundPrimary,
        borderColor: textFaint,
        opacity: 1,
      },
    },
  }

  const matrixCell = {
    label: {
      color: textMuted,
    },
    itemStyle: {
      borderColor: backgroundModifierBorder,
    },
  }

  const matrixHeader = {
    ...matrixCell,
    dividerLineStyle: {
      color: backgroundModifierBorder,
    },
  }

  return {
    darkMode,
    backgroundColor: 'transparent',
    color: [...palette],
    textStyle,
    title: {
      textStyle: {
        color: textNormal,
      },
      subtextStyle: {
        color: textMuted,
      },
    },
    legend: {
      textStyle: {
        color: textNormal,
      },
      inactiveColor: textFaint,
      pageTextStyle: {
        color: textMuted,
      },
      pageIconColor: textNormal,
      pageIconInactiveColor: backgroundModifierBorder,
    },
    tooltip: {
      backgroundColor: backgroundSecondary,
      borderColor: backgroundModifierBorder,
      textStyle: {
        color: textNormal,
      },
    },
    categoryAxis: axisCommon,
    valueAxis: axisCommon,
    timeAxis: axisCommon,
    logAxis: axisCommon,
    grid: {
      borderColor: backgroundModifierBorder,
    },
    radar: {
      axisName: {
        color: textMuted,
      },
      axisLine: axisCommon.axisLine,
      splitLine: axisCommon.splitLine,
      splitArea: {
        areaStyle: splitAreaStyle,
      },
    },
    matrix: {
      x: matrixHeader,
      y: matrixHeader,
      body: matrixCell,
      // The corner has no border by default, so set only its text color.
      corner: {
        label: {
          color: textMuted,
        },
      },
      backgroundStyle: {
        borderColor: backgroundModifierBorder,
      },
    },
    visualMap: {
      textStyle: {
        color: textMuted,
      },
      // A visual map without a color range, such as a bubble size scale, uses this color.
      ...(palette[0] !== undefined ? { contentColor: palette[0] } : {}),
      inactiveColor: backgroundModifierBorder,
    },
    treemap: {
      breadcrumb: {
        itemStyle: {
          color: backgroundSecondary,
          textStyle: {
            color: textNormal,
          },
        },
        emphasis: {
          itemStyle: {
            color: backgroundModifierBorder,
          },
        },
      },
    },
    line: {
      itemStyle: {
        borderWidth: 1,
      },
      lineStyle: {
        width: 2,
      },
      symbolSize: 4,
      symbol: 'emptyCircle',
      smooth: false,
    },
    bar: {
      itemStyle: {
        barBorderWidth: 0,
        barBorderColor: '#ccc',
      },
    },
    pie: {
      itemStyle: {
        borderWidth: 0,
        borderColor: '#ccc',
      },
    },
    scatter: {
      itemStyle: {
        borderWidth: 0,
        borderColor: '#ccc',
      },
    },
    // ECharts draws white borders and bright lines, also on a dark background.
    sunburst: {
      itemStyle: {
        borderColor: backgroundPrimary,
      },
    },
    // Without these colors, ECharts draws a white track and dark text.
    gauge: {
      axisLine: { lineStyle: { color: [[1, backgroundModifierBorder]] } },
      axisTick: { lineStyle: { color: textFaint } },
      splitLine: { lineStyle: { color: textFaint } },
      axisLabel: { color: textMuted },
      title: { color: textMuted },
      detail: { color: textNormal },
    },
    tree: {
      lineStyle: {
        color: textFaint,
      },
    },
  }
}

/**
 * Resolves the active theme name with strict precedence:
 * 1. View-level override (when not 'default').
 * 2. Plugin-level selectedTheme setting (when non-empty).
 * 3. Auto-derived Obsidian theme (when CSS custom properties exist).
 * 4. Fallback binary dark/light theme ('dark' or undefined).
 */
export function resolveTheme(
  chartTheme: string | undefined,
  pluginTheme: string | undefined,
  hasAutoTheme: boolean,
  isDark: boolean,
): string | undefined {
  return chartTheme && chartTheme !== 'default'
    ? chartTheme
    : pluginTheme
      ? pluginTheme
      : hasAutoTheme
        ? OBSIDIAN_AUTO_THEME_NAME
        : isDark
          ? 'dark'
          : undefined
}

export interface ResolvedThemeContext {
  readonly theme: string | undefined
  readonly isDarkMode: boolean
  readonly autoTheme?: ObsidianEChartsTheme
}

export function isObsidianDarkMode(target?: StyleResolverTarget | Element | null): boolean {
  const doc =
    target?.ownerDocument ?? (typeof activeDocument !== 'undefined' ? activeDocument : undefined)
  return doc?.body?.classList?.contains('theme-dark') ?? false
}

export function resolveThemeContext(
  target: StyleResolverTarget | Element | null,
  chartTheme: string | undefined,
  pluginTheme: string | undefined,
): ResolvedThemeContext {
  const tokens = extractObsidianCssTokens(target)
  const autoTheme = tokens ? buildEChartsThemeFromObsidian(tokens) : undefined
  const dark = isObsidianDarkMode(target)
  const theme = resolveTheme(chartTheme, pluginTheme, tokens !== null, dark)
  const isDarkMode =
    theme === 'dark' || ((theme === OBSIDIAN_AUTO_THEME_NAME || theme === undefined) && dark)

  return {
    theme,
    isDarkMode,
    ...(autoTheme ? { autoTheme } : {}),
  }
}

export interface CustomThemeInput {
  readonly name: string
  readonly json: string
}

export interface ParsedCustomThemes {
  readonly valid: readonly { readonly name: string; readonly theme: object }[]
  readonly invalidNames: readonly string[]
}

export function partitionCustomThemes(
  customThemes: readonly CustomThemeInput[],
): ParsedCustomThemes {
  const parsed = R.map(customThemes, entry => {
    const theme = parseTheme(entry.json)
    return { name: entry.name, theme: theme && withSizeScaleColor(theme) }
  })

  const [valid, invalid] = R.partition(
    parsed,
    (entry): entry is { readonly name: string; readonly theme: object } => entry.theme !== null,
  )

  return {
    valid,
    invalidNames: R.map(invalid, entry => entry.name),
  }
}
