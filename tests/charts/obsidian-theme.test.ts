import * as R from 'remeda'
import { describe, expect, it } from 'bun:test'
import { init, registerTheme } from 'echarts'
import type { EChartsOption } from 'echarts'
import {
  extractObsidianCssTokens,
  buildEChartsThemeFromObsidian,
  resolveTheme,
  resolveThemeContext,
  partitionCustomThemes,
  OBSIDIAN_AUTO_THEME_NAME,
} from '../../src/charts/obsidian-theme'
import type { StyleResolverTarget } from '../../src/charts/obsidian-theme'
import { DEFAULT_CATEGORICAL_PALETTE } from '../../src/charts/transformers/palette'

function createMockTarget(cssVars: Record<string, string>, isDark = false): StyleResolverTarget {
  return {
    ownerDocument: {
      body: {
        classList: {
          contains: (token: string) => token === 'theme-dark' && isDark,
        },
      },
      defaultView: {
        getComputedStyle: () => ({
          getPropertyValue: (prop: string) => cssVars[prop] ?? '',
        }),
      },
    },
  }
}

class MockCanvasContext2d {
  private current = '#000000'
  private readonly resolvedColors: Readonly<Record<string, string>>

  constructor(resolvedColors: Readonly<Record<string, string>>) {
    this.resolvedColors = resolvedColors
  }

  get fillStyle(): string {
    return this.current
  }

  set fillStyle(value: string) {
    const normalized = this.resolvedColors[value]
    this.current =
      normalized !== undefined
        ? normalized
        : value === '#000000' || value === '#ffffff'
          ? value
          : this.current
  }
}

function createMockTargetWithCanvas(
  cssVars: Readonly<Record<string, string>>,
  resolvedColors: Readonly<Record<string, string>>,
  isDark = false,
): StyleResolverTarget {
  const ctx = new MockCanvasContext2d(resolvedColors)

  return {
    ownerDocument: {
      body: {
        classList: {
          contains: (token: string) => token === 'theme-dark' && isDark,
        },
      },
      defaultView: {
        getComputedStyle: () => ({
          getPropertyValue: (prop: string) => cssVars[prop] ?? '',
        }),
      },
      createElement: (tagName: string) =>
        tagName === 'canvas' ? { getContext: (id: string) => (id === '2d' ? ctx : null) } : null,
    },
  }
}

describe('obsidian-theme', () => {
  describe('extractObsidianCssTokens', () => {
    it('should return null when no core Obsidian CSS custom properties are defined', () => {
      const mockTarget = createMockTarget({})
      const tokens = extractObsidianCssTokens(mockTarget)
      expect(tokens).toBeNull()
    })

    it('should extract core colors, borders, and dark mode state when properties are defined', () => {
      const cssVars: Record<string, string> = {
        '--text-normal': '#ffffff',
        '--text-muted': '#a0a0a0',
        '--text-faint': '#606060',
        '--text-accent': '#aa88ff',
        '--interactive-accent': '#7b68ee',
        '--background-primary': '#1e1e1e',
        '--background-secondary': '#252526',
        '--background-modifier-border': '#333333',
        '--font-interface': 'Inter, sans-serif',
        '--color-blue': '#409eff',
        '--color-green': '#67c23a',
        '--color-yellow': '#e6a23c',
        '--color-red': '#f56c6c',
      }

      const mockTarget = createMockTarget(cssVars, true)
      const tokens = extractObsidianCssTokens(mockTarget)
      expect(tokens).not.toBeNull()
      expect(tokens?.darkMode).toBe(true)
      expect(tokens?.textNormal).toBe('#ffffff')
      expect(tokens?.textMuted).toBe('#a0a0a0')
      expect(tokens?.textFaint).toBe('#606060')
      expect(tokens?.interactiveAccent).toBe('#7b68ee')
      expect(tokens?.backgroundPrimary).toBe('#1e1e1e')
      expect(tokens?.backgroundSecondary).toBe('#252526')
      expect(tokens?.backgroundModifierBorder).toBe('#333333')
      expect(tokens?.fontFamily).toBe('Inter, sans-serif')
      expect(tokens?.palette).toEqual(['#7b68ee', '#409eff', '#67c23a', '#e6a23c', '#f56c6c'])
    })

    it('should fall back to DEFAULT_CATEGORICAL_PALETTE if fewer than 3 custom colors are set', () => {
      const cssVars: Record<string, string> = {
        '--text-normal': '#222222',
        '--interactive-accent': '#7b68ee',
        '--color-blue': '#409eff',
      }

      const mockTarget = createMockTarget(cssVars, false)
      const tokens = extractObsidianCssTokens(mockTarget)
      expect(tokens).not.toBeNull()
      expect(tokens?.palette).toEqual(DEFAULT_CATEGORICAL_PALETTE)
    })

    it('should normalize calc() and named CSS colors via canvas context while preserving genuine black and invalid strings', () => {
      const cssVars: Record<string, string> = {
        '--text-normal': 'rgb(0, 0, 0)',
        '--background-primary': '#ffffff',
        '--interactive-accent': 'hsl(calc(258 - 1), calc(88% * 1.01), calc(66% * 1.075))',
        '--color-blue': '#086ddd',
        '--color-green': '#08b94e',
        '--background-modifier-border': 'unparseable-color',
        '--font-interface': 'Inter, sans-serif',
      }
      const resolvedColors: Record<string, string> = {
        'rgb(0, 0, 0)': '#000000',
        'hsl(calc(258 - 1), calc(88% * 1.01), calc(66% * 1.075))': '#8e6cf0',
        '#086ddd': '#086ddd',
        '#08b94e': '#08b94e',
      }

      const mockTarget = createMockTargetWithCanvas(cssVars, resolvedColors, false)
      const tokens = extractObsidianCssTokens(mockTarget)
      expect(tokens).not.toBeNull()
      expect(tokens?.textNormal).toBe('#000000')
      expect(tokens?.interactiveAccent).toBe('#8e6cf0')
      expect(tokens?.backgroundModifierBorder).toBe('unparseable-color')
      expect(tokens?.fontFamily).toBe('Inter, sans-serif')
      expect(tokens?.palette).toEqual(['#8e6cf0', '#086ddd', '#08b94e'])
    })
  })

  describe('buildEChartsThemeFromObsidian', () => {
    it('should build a valid ECharts theme object with transparent background and themed components', () => {
      const mockTokens = {
        darkMode: true,
        backgroundPrimary: '#1e1e1e',
        backgroundSecondary: '#252526',
        backgroundModifierBorder: '#333333',
        textNormal: '#ffffff',
        textMuted: '#a0a0a0',
        textFaint: '#606060',
        textAccent: '#aa88ff',
        interactiveAccent: '#7b68ee',
        fontFamily: 'Inter',
        palette: ['#7b68ee', '#409eff', '#67c23a'],
      }

      const theme = buildEChartsThemeFromObsidian(mockTokens)
      expect(theme.darkMode).toBe(true)
      expect(theme.backgroundColor).toBe('transparent')
      expect(theme.color).toEqual(['#7b68ee', '#409eff', '#67c23a'])
      expect(theme.textStyle).toEqual({ color: '#ffffff', fontFamily: 'Inter' })

      expect(theme.categoryAxis.axisLabel.color).toBe('#a0a0a0')
      expect(theme.categoryAxis.axisLine.lineStyle.color).toBe('#333333')
      expect(theme.tooltip.backgroundColor).toBe('#252526')
      expect(theme.tooltip.borderColor).toBe('#333333')
      expect(theme.tooltip.textStyle.color).toBe('#ffffff')
      expect(theme.legend.textStyle.color).toBe('#ffffff')
      expect(theme.legend.inactiveColor).toBe('#606060')
    })

    it('makes the active legend page arrow stand out more than the inactive one', () => {
      const { legend } = buildEChartsThemeFromObsidian({
        darkMode: true,
        backgroundPrimary: '#1e1e1e',
        backgroundSecondary: '#252526',
        backgroundModifierBorder: '#333333',
        textNormal: '#ffffff',
        textMuted: '#a0a0a0',
        textFaint: '#606060',
        textAccent: '#7b68ee',
        interactiveAccent: '#7b68ee',
        palette: ['#7b68ee', '#409eff', '#67c23a'],
      })
      expect(legend.pageIconColor).toBe('#ffffff')
      expect(legend.pageIconInactiveColor).toBe('#333333')
      expect(legend.pageTextStyle.color).toBe('#a0a0a0')
    })
  })

  describe('rendered colors in dark mode', () => {
    const tokens = {
      darkMode: true,
      backgroundPrimary: '#1e1e1e',
      backgroundSecondary: '#252526',
      backgroundModifierBorder: '#333333',
      textNormal: '#ffffff',
      textMuted: '#a0a0a1',
      textFaint: '#606060',
      textAccent: '#7b68ee',
      interactiveAccent: '#7b68ee',
      palette: ['#7b68ee', '#409eff', '#67c23a'],
    }

    function renderStyles(
      option: EChartsOption,
    ): readonly { readonly text: string; readonly fill: string; readonly stroke: string }[] {
      registerTheme('dark-colors-test', buildEChartsThemeFromObsidian(tokens))
      const chart = init(null, 'dark-colors-test', {
        renderer: 'svg',
        ssr: true,
        width: 400,
        height: 300,
      })
      try {
        chart.setOption(option)
        chart.renderToSVGString()
        return chart
          .getZr()
          .storage.getDisplayList()
          .map(({ style }) => ({
            text: String(style['text'] ?? ''),
            fill: String(style['fill'] ?? ''),
            stroke: String(style['stroke'] ?? ''),
          }))
      } finally {
        chart.dispose()
      }
    }

    it('draws matrix headers in the muted Obsidian text color', () => {
      const headers = renderStyles({
        matrix: { x: { data: ['Sleep'] }, y: { data: ['Mood'] } },
      }).filter(({ text }) => text === 'Sleep' || text === 'Mood')
      expect(headers.map(({ fill }) => fill)).toEqual([tokens.textMuted, tokens.textMuted])
    })

    it('draws value axis bands in the secondary Obsidian background color', () => {
      const fills = renderStyles({
        xAxis: { type: 'category', data: ['A'] },
        yAxis: { min: 0, max: 10, splitArea: { show: true } },
      }).map(({ fill }) => fill)
      expect(fills).toContain(tokens.backgroundSecondary)
    })

    it('draws minor grid lines in the Obsidian border color', () => {
      const hidden = { show: false }
      const strokes = renderStyles({
        xAxis: { type: 'category', data: ['A'], show: false },
        yAxis: {
          min: 0,
          max: 10,
          axisLine: hidden,
          axisTick: hidden,
          splitLine: hidden,
          minorSplitLine: { show: true },
        },
      })
        .map(({ stroke }) => stroke)
        .filter(stroke => stroke !== '')
      expect(R.unique(strokes)).toEqual([tokens.backgroundModifierBorder])
    })

    it('draws an axis break in the Obsidian background color', () => {
      const fills = renderStyles({
        xAxis: { type: 'category', data: ['A'] },
        yAxis: { min: 0, max: 100, breaks: [{ start: 10, end: 90, gap: '5%' }] },
      }).map(({ fill }) => fill)
      expect(fills).toContain(tokens.backgroundPrimary)
      expect(fills).not.toContain('#fff')
    })

    it('draws radar bands and axis names in Obsidian colors', () => {
      const styles = renderStyles({
        radar: { indicator: [{ name: 'Speed' }, { name: 'Power' }, { name: 'Skill' }] },
      })
      expect(styles.map(({ fill }) => fill)).toContain(tokens.backgroundSecondary)
      expect(styles.find(({ text }) => text === 'Speed')?.fill).toBe(tokens.textMuted)
    })

    it('draws a bubble size scale in the first palette color', () => {
      const fills = renderStyles({
        visualMap: { type: 'piecewise', min: 0, max: 10, inRange: { symbolSize: [4, 20] } },
      }).map(({ fill }) => fill)
      expect(fills).toContain(tokens.palette[0] ?? 'no palette')
    })

    it('separates sunburst segments with the Obsidian background color', () => {
      const strokes = renderStyles({
        series: [{ type: 'sunburst', data: [{ name: 'Build', value: 2 }] }],
      }).map(({ stroke }) => stroke)
      expect(strokes).toContain(tokens.backgroundPrimary)
      expect(strokes).not.toContain('white')
    })

    it('draws the track and the text of a gauge in Obsidian colors', () => {
      const styles = renderStyles({
        series: [{ type: 'gauge', progress: { show: true }, data: [{ name: 'Books', value: 31 }] }],
      })
      expect(styles.map(({ fill }) => fill)).toContain(tokens.backgroundModifierBorder)
      expect(styles.find(({ text }) => text === 'Books')?.fill).toBe(tokens.textMuted)
      expect(styles.find(({ text }) => text === '31')?.fill).toBe(tokens.textNormal)
    })

    it('draws tree branches in the faint Obsidian text color', () => {
      const strokes = renderStyles({
        series: [{ type: 'tree', data: [{ name: 'Site', children: [{ name: 'Build' }] }] }],
      }).map(({ stroke }) => stroke)
      expect(strokes).toContain(tokens.textFaint)
    })
  })

  describe('resolveTheme', () => {
    it('should prioritize chart-level theme option over plugin and auto theme', () => {
      const resolved = resolveTheme('custom-user-theme', 'plugin-theme', true, false)
      expect(resolved).toBe('custom-user-theme')
    })

    it('should prioritize plugin-level selectedTheme when chart-level option is default', () => {
      const resolved = resolveTheme('default', 'plugin-theme', true, false)
      expect(resolved).toBe('plugin-theme')
    })

    it('should prioritize plugin-level selectedTheme when chart-level option is undefined', () => {
      const resolved = resolveTheme(undefined, 'plugin-theme', true, false)
      expect(resolved).toBe('plugin-theme')
    })

    it('should use OBSIDIAN_AUTO_THEME_NAME when default and auto theme is available', () => {
      const resolved = resolveTheme('default', '', true, true)
      expect(resolved).toBe(OBSIDIAN_AUTO_THEME_NAME)
    })

    it('should fall back to dark when default and auto theme is unavailable in dark mode', () => {
      const resolved = resolveTheme('default', '', false, true)
      expect(resolved).toBe('dark')
    })

    it('should fall back to undefined when default and auto theme is unavailable in light mode', () => {
      const resolved = resolveTheme('default', '', false, false)
      expect(resolved).toBeUndefined()
    })
  })

  describe('resolveThemeContext', () => {
    it('should return autoTheme and isDarkMode=true when dark Obsidian tokens are present', () => {
      const mockTarget = createMockTarget({ '--text-normal': '#ffffff' }, true)
      const context = resolveThemeContext(mockTarget, 'default', '')
      expect(context.theme).toBe(OBSIDIAN_AUTO_THEME_NAME)
      expect(context.isDarkMode).toBe(true)
      expect(context.autoTheme).toBeDefined()
    })

    it('should prioritize custom chart theme over dark-mode fallback for isDarkMode', () => {
      const mockTarget = createMockTarget({ '--text-normal': '#ffffff' }, true)
      const context = resolveThemeContext(mockTarget, 'custom-light', '')
      expect(context.theme).toBe('custom-light')
      expect(context.isDarkMode).toBe(false)
    })
  })

  describe('partitionCustomThemes', () => {
    it('should separate valid JSON object themes from invalid ones', () => {
      const result = partitionCustomThemes([
        { name: 'valid-theme', json: '{"color":["#111111"]}' },
        { name: 'bad-json', json: '{not-valid' },
        { name: 'not-object', json: '[1, 2, 3]' },
      ])
      expect(result.valid).toMatchObject([{ name: 'valid-theme', theme: { color: ['#111111'] } }])
      expect(result.invalidNames).toEqual(['bad-json', 'not-object'])
    })

    it.each([
      ['uses the first theme color for a size scale', {}, '#111111'],
      ['keeps the size scale color of the theme', { contentColor: '#222222' }, '#222222'],
    ])('%s', (_name, visualMap, contentColor) => {
      const { valid } = partitionCustomThemes([
        { name: 'brand', json: JSON.stringify({ color: ['#111111', '#333333'], visualMap }) },
      ])
      expect(valid).toMatchObject([{ theme: { visualMap: { contentColor } } }])
    })

    it('accepts a theme without colors', () => {
      const { valid } = partitionCustomThemes([{ name: 'plain', json: '{"darkMode":true}' }])
      expect(valid).toEqual([{ name: 'plain', theme: { darkMode: true } }])
    })
  })
})
