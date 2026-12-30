import { describe, it, expect, mock, spyOn, beforeAll, afterAll, afterEach } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import * as echarts from 'echarts'
import { formatBaseSchema } from '../../scripts/base-schema'
import { registry as exampleSpecs } from '../../scripts/vault-gen/registry'
import type { BasesAllOptions, BasesViewRegistration } from 'obsidian'
import type {
  CHART_VIEW_REGISTRATIONS as ChartViewRegistrationsType,
  registerChartViews as registerChartViewsType,
} from '../../src/views/register-views'

interface MockDomElement {
  readonly className: string
  readonly clientWidth: number
  readonly style: Record<string, string>
  readonly classList: {
    readonly add: (cls: string) => void
    readonly remove: (cls: string) => void
    readonly contains: (cls: string) => boolean
  }
  readonly createDiv: (opts?: { readonly cls?: string }) => MockDomElement
  readonly setText: () => void
}

function createMockElement(cls = ''): MockDomElement {
  return {
    className: cls,
    clientWidth: 640,
    style: {},
    classList: {
      add: () => undefined,
      remove: () => undefined,
      contains: () => false,
    },
    createDiv: (opts?: { readonly cls?: string }) => createMockElement(opts?.cls ?? ''),
    setText: () => undefined,
  }
}

class MockBasesView {
  config: {
    get: (key: string) => unknown
    getAsPropertyId: () => undefined
    getDisplayName: (id: string) => string
  } = {
    get: () => undefined,
    getAsPropertyId: () => undefined,
    getDisplayName: (id: string) => id.replace(/^note\./, ''),
  }

  data: {
    data: readonly unknown[]
    properties: readonly string[]
  } = {
    data: [],
    properties: [],
  }

  app = {
    workspace: {
      on: () => ({}),
      openLinkText: () => Promise.resolve(),
      trigger: () => undefined,
    },
  }

  setConfigGetter(getter: (key: string) => unknown): void {
    this.config = {
      ...this.config,
      get: getter,
    }
  }

  setAllProperties(): void {}

  setData(data: { data: readonly unknown[]; properties: readonly string[] }): void {
    this.data = data
  }
}

class MockExtraButtonComponent {
  setIcon(): this {
    return this
  }

  setTooltip(): this {
    return this
  }

  onClick(): this {
    return this
  }
}

void mock.module('obsidian', () => ({
  BasesView: MockBasesView,
  ExtraButtonComponent: MockExtraButtonComponent,
  Keymap: {
    isModEvent: () => false,
    isModifier: () => false,
  },
  Menu: class {},
  Modal: class {},
  Notice: class {},
  Platform: { isMobile: false },
  PluginSettingTab: class {},
  Setting: class {},
  parseYaml,
}))

interface CustomThemeSetting {
  readonly name: string
  readonly json: string
}

function makePluginStub(
  initialCustomThemes: readonly CustomThemeSetting[] = [],
  selectedTheme = 'default',
): any {
  let registeredEntries: readonly (readonly [string, BasesViewRegistration])[] = []
  let customThemes = initialCustomThemes
  return {
    get settings() {
      return {
        defaultHeight: '400px',
        selectedTheme,
        customThemes,
        upColor: '#14b143',
        downColor: '#ef232a',
      }
    },
    setCustomThemes: (nextThemes: readonly CustomThemeSetting[]) => {
      customThemes = nextThemes
    },
    getRegisteredEntries: () => registeredEntries,
    getRegistration: (type: string) => registeredEntries.find(([t]) => t === type)?.[1],
    registerBasesView: (type: string, registration: BasesViewRegistration) => {
      registeredEntries = [...registeredEntries, [type, registration]]
    },
    registerChartView: () => undefined,
    unregisterChartView: () => undefined,
    setActiveChartView: () => undefined,
  }
}

function makeControllerStub(): any {
  return {}
}

function makeScrollElStub(): any {
  return createMockElement()
}

function makeViewConfigStub(): any {
  return {}
}

function findThemeDropdown(
  options: readonly BasesAllOptions[],
): Record<string, string> | undefined {
  const themeOption = options.find(
    option => 'key' in option && option.key === 'theme' && option.type === 'dropdown',
  )
  return themeOption && 'key' in themeOption && themeOption.type === 'dropdown'
    ? themeOption.options
    : undefined
}

const OPTION_ROWS = Array.from({ length: 12 }, (_, i) => ({
  note: {
    category: `c${i % 4}`,
    series: `s${i % 3}`,
    path: `a/b${i % 3}/c${i}`,
    source: `x${i % 3}`,
    target: `y${i % 4}`,
    date: `2024-01-${String(i + 1).padStart(2, '0')}`,
    end: `2024-02-${String(i + 1).padStart(2, '0')}`,
    amount: i * 1234 + 5,
    size: i * 3 + 1,
    other: 20 - i,
    high: i + 30,
    total: i === 11,
  },
}))

const DEFAULT_PROPERTIES: Readonly<Record<string, string>> = {
  xAxisProp: 'category',
  yAxisProp: 'amount',
  seriesProp: 'series',
  valueProp: 'amount',
  sizeProp: 'size',
  totalProp: 'total',
  overlayProp: 'size',
  sourceProp: 'source',
  targetProp: 'target',
  categoryProp: 'series',
  openProp: 'size',
  closeProp: 'other',
  lowProp: 'size',
  highProp: 'high',
  taskProp: 'category',
  startProp: 'date',
  endProp: 'end',
}

const CHART_PROPERTIES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'sankey-chart': { xAxisProp: 'source', yAxisProp: 'target' },
  'tree-chart': { xAxisProp: 'path' },
  'treemap-chart': { xAxisProp: 'path' },
  'sunburst-chart': { xAxisProp: 'path' },
  'calendar-chart': { xAxisProp: 'date' },
  'theme-river-chart': { xAxisProp: 'date' },
  'lines-chart': {
    xAxisProp: 'size',
    yAxisProp: 'other',
    end_x_prop: 'high',
    end_y_prop: 'amount',
  },
  'bullet-chart': { targetProp: 'size' },
}

// An option can need a second option. For example, a legend position needs a legend.
const OPTION_CONTEXTS: ReadonlyArray<Readonly<Record<string, unknown>>> = [
  { showLegend: true },
  { showLegend: true, legendPosition: 'right', areaStyle: true },
  { showLegend: true, metricProps: 'note.size,note.other', xProp: 'note.size,note.other' },
]

const TEXT_OPTION_VALUES = [
  '7',
  '40%',
  '{value} pts',
  'compact',
  'YYYY-MM',
  'red,blue',
  '0:red,50:blue',
]

// ECharts gives a tooltip or label function one of these, for each chart type.
const FORMATTER_ARGUMENTS: readonly unknown[] = [
  1234.5,
  { value: 1234.5, name: 'n', percent: 5, seriesName: 's' },
  { value: ['2024-01-01', 1234.5] },
  { value: { x: 'c1', y: 1234.5, s: 's', value: 1234.5 } },
  [{ name: 'n', seriesName: 's', data: { value: 1234.5, start: 0, end: 1 } }],
]

/** Makes chart options comparable: the text that a function gives replaces the function. */
function serializeChartOption(option: unknown): string {
  return JSON.stringify(option, (_key, value: unknown) =>
    typeof value === 'function'
      ? FORMATTER_ARGUMENTS.map(argument => {
          try {
            return String(value(argument))
          } catch {
            return 'not for this chart'
          }
        })
      : value,
  )
}

describe('Chart view registration and custom themes', () => {
  const hadActiveDocument = 'activeDocument' in globalThis
  const previousActiveDocument: unknown = Reflect.get(globalThis, 'activeDocument')
  const hadWindow = 'window' in globalThis
  const previousWindow: unknown = Reflect.get(globalThis, 'window')
  const hadDocument = 'document' in globalThis
  const previousDocument: unknown = Reflect.get(globalThis, 'document')

  let registerChartViews: typeof registerChartViewsType
  let chartViewRegistrations: typeof ChartViewRegistrationsType
  let initSpy: { mockRestore: () => void } | null = null

  beforeAll(async () => {
    if (!hadWindow) {
      Reflect.set(globalThis, 'window', globalThis)
    }
    if (!hadDocument) {
      Reflect.set(globalThis, 'document', {
        createElement: () => ({
          getContext: () => ({
            getImageData: () => ({ data: [] }),
            fillText: () => undefined,
            measureText: () => ({ width: 10 }),
          }),
        }),
      })
    }
    if (!hadActiveDocument) {
      Reflect.set(globalThis, 'activeDocument', {
        body: { classList: { contains: () => false } },
      })
    }
    const [registerMod, i18nMod] = await Promise.all([
      import('../../src/views/register-views'),
      import('../../src/lang/i18n'),
    ])
    registerChartViews = registerMod.registerChartViews
    chartViewRegistrations = registerMod.CHART_VIEW_REGISTRATIONS
    await i18nMod.initializeI18n()
  })

  afterEach(() => {
    initSpy?.mockRestore()
    initSpy = null
  })

  afterAll(() => {
    if (!hadActiveDocument) {
      Reflect.deleteProperty(globalThis, 'activeDocument')
    } else {
      Reflect.set(globalThis, 'activeDocument', previousActiveDocument)
    }
    if (!hadDocument) {
      Reflect.deleteProperty(globalThis, 'document')
    } else {
      Reflect.set(globalThis, 'document', previousDocument)
    }
    if (!hadWindow) {
      Reflect.deleteProperty(globalThis, 'window')
    } else {
      Reflect.set(globalThis, 'window', previousWindow)
    }
  })

  it('includes saved custom themes in theme dropdown options for every registered view', () => {
    const plugin = makePluginStub([
      { name: 'Brand Light', json: '{"color":["#112233"]}' },
      { name: 'Ocean Dark', json: '{"color":["#445566"]}' },
    ])

    registerChartViews(plugin)

    const entries: readonly (readonly [string, BasesViewRegistration])[] =
      plugin.getRegisteredEntries()
    expect(entries).toHaveLength(chartViewRegistrations.length)

    entries.forEach(([type, registration]) => {
      const options = registration.options?.(makeViewConfigStub()) ?? []
      const themeOptions = findThemeDropdown(options)
      expect(themeOptions, `missing theme dropdown for ${type}`).toBeDefined()
      expect(themeOptions?.['default']).toBeString()
      expect(themeOptions?.['Brand Light']).toBe('Brand Light')
      expect(themeOptions?.['Ocean Dark']).toBe('Ocean Dark')
    })
  })

  it('lists the height and the ECharts override for every registered view, and the title and description for every preset chart', () => {
    const plugin = makePluginStub()
    registerChartViews(plugin)

    const entries: readonly (readonly [string, BasesViewRegistration])[] =
      plugin.getRegisteredEntries()
    entries.forEach(([type, registration]) => {
      const keys = (registration.options?.(makeViewConfigStub()) ?? []).flatMap(option =>
        'key' in option ? [option.key] : [],
      )
      const expected =
        type === 'echarts'
          ? ['height', 'echartsOption']
          : ['height', 'echartsOption', 'title', 'description']
      expect(
        expected.filter(key => !keys.includes(key)),
        `missing options of ${type}`,
      ).toEqual([])
      expect(new Set(keys).size, `repeated options in ${type}`).toBe(keys.length)
    })
  })

  it('lists only options that change the chart', () => {
    const plugin = makePluginStub()
    registerChartViews(plugin)
    let drawn: unknown = null
    const mockChart: any = {
      setOption: (option: unknown) => {
        drawn = option
      },
      resize: () => undefined,
      clear: () => undefined,
      dispose: () => undefined,
      on: () => undefined,
      off: () => undefined,
    }
    initSpy = spyOn(echarts, 'init').mockReturnValue(mockChart)

    const entries: readonly (readonly [string, BasesViewRegistration])[] =
      plugin.getRegisteredEntries()
    const withoutEffect = entries
      // The first has only one chart option, and the second needs a map file.
      .filter(([type]) => type !== 'echarts' && type !== 'map-chart')
      .flatMap(([type, registration]) => {
        const render = (config: Readonly<Record<string, unknown>>): string => {
          drawn = null
          const view: any = registration.factory(makeControllerStub(), makeScrollElStub())
          Reflect.set(view, 'config', {
            get: (key: string) => config[key],
            getAsPropertyId: (key: string) => config[key],
            getDisplayName: (id: string) => id.replace(/^note\./, ''),
          })
          Reflect.set(view, 'data', { data: OPTION_ROWS, properties: [] })
          view.onDataUpdated()
          return serializeChartOption(drawn)
        }

        const options = (registration.options?.(makeViewConfigStub()) ?? []).filter(
          option => 'key' in option,
        )
        const properties = { ...DEFAULT_PROPERTIES, ...CHART_PROPERTIES[type] }
        const base = Object.fromEntries(
          options.flatMap(({ key }) => {
            const property = properties[key]
            return property === undefined ? [] : [[key, `note.${property}`]]
          }),
        )
        const contexts = [{}, ...OPTION_CONTEXTS].map(context => ({ ...base, ...context }))
        expect(
          contexts.some(context => render(context) !== 'null'),
          `${type} draws a chart`,
        ).toBe(true)

        return (
          options
            // These two change the chart element and not the ECharts option.
            .filter(({ key }) => key !== 'theme' && key !== 'height')
            .filter(option => {
              const values =
                option.type === 'toggle'
                  ? [true, false]
                  : option.type === 'dropdown'
                    ? Object.keys(option.options)
                    : option.key === 'echartsOption'
                      ? ['{"backgroundColor":"red"}']
                      : option.key in base
                        ? [undefined, 'note.other', 'note.series']
                        : TEXT_OPTION_VALUES
              return !contexts.some(context => {
                const before = render(context)
                return values.some(value => render({ ...context, [option.key]: value }) !== before)
              })
            })
            .map(({ key }) => `${type}: ${key}`)
        )
      })

    expect(withoutEffect).toEqual([])
  })

  it('agrees with the published schema of the view options', async () => {
    const schema = await Bun.file(
      new URL('../../docs/base-chart-views.schema.json', import.meta.url),
    ).text()
    const views = chartViewRegistrations.map(({ type, getName, options }) => ({
      type,
      name: getName(),
      options: options(),
    }))
    expect(schema, 'run "bun run schema:generate"').toBe(formatBaseSchema(views))
  })

  it('has each option that the example vault uses', () => {
    const unknownOptions = exampleSpecs.flatMap(spec =>
      spec.variants.flatMap(({ viewName, viewType, literalOptions, propBindings }) => {
        const options =
          chartViewRegistrations.find(({ type }) => type === viewType)?.options() ?? []
        return Object.entries({ ...literalOptions, ...propBindings })
          .filter(([key, value]) => {
            const option = options.find(candidate => candidate.key === key)
            return (
              option === undefined ||
              (option.type === 'dropdown' && key !== 'theme' && !(String(value) in option.options))
            )
          })
          .map(([key, value]) => `${viewType} (${viewName}): ${key}=${String(value)}`)
      }),
    )
    expect(unknownOptions).toEqual([])
  })

  it('reflects newly saved custom themes when view options are reopened after registration', () => {
    const plugin = makePluginStub([])
    registerChartViews(plugin)

    expect(
      findThemeDropdown(plugin.getRegistration('bar-chart')?.options?.(makeViewConfigStub()) ?? []),
    ).not.toHaveProperty('Sunset')

    plugin.setCustomThemes([{ name: 'Sunset', json: '{"color":["#ff6600"]}' }])

    const barThemeOptions = findThemeDropdown(
      plugin.getRegistration('bar-chart')?.options?.(makeViewConfigStub()) ?? [],
    )
    const pieThemeOptions = findThemeDropdown(
      plugin.getRegistration('pie-chart')?.options?.(makeViewConfigStub()) ?? [],
    )

    expect(barThemeOptions?.['Sunset']).toBe('Sunset')
    expect(pieThemeOptions?.['Sunset']).toBe('Sunset')
  })

  it('applies persisted per-view custom themes independently across bar and pie views', () => {
    const plugin = makePluginStub(
      [
        { name: 'Brand Light', json: '{"color":["#112233"]}' },
        { name: 'Ocean Dark', json: '{"color":["#445566"]}' },
      ],
      'Brand Light',
    )
    registerChartViews(plugin)

    const mockChart: any = {
      setOption: () => undefined,
      resize: () => undefined,
      dispose: () => undefined,
      on: () => undefined,
      off: () => undefined,
    }
    const spy = spyOn(echarts, 'init').mockReturnValue(mockChart)
    initSpy = spy

    const barRegistration: BasesViewRegistration | undefined = plugin.getRegistration('bar-chart')
    const pieRegistration: BasesViewRegistration | undefined = plugin.getRegistration('pie-chart')
    expect(barRegistration).toBeDefined()
    expect(pieRegistration).toBeDefined()

    const sampleData = {
      data: [
        { note: { Category: 'Alpha', Amount: 10 } },
        { note: { Category: 'Beta', Amount: 20 } },
      ],
      properties: ['note.Category', 'note.Amount'],
    }

    const barView: any = barRegistration?.factory(makeControllerStub(), makeScrollElStub())
    const pieView: any = pieRegistration?.factory(makeControllerStub(), makeScrollElStub())

    const barConfigValues: Record<string, unknown> = {
      xAxisProp: 'note.Category',
      yAxisProp: 'note.Amount',
      theme: 'Ocean Dark',
    }
    const pieConfigValues: Record<string, unknown> = {
      xAxisProp: 'note.Category',
      yAxisProp: 'note.Amount',
      theme: 'default',
    }

    Reflect.set(barView, 'config', {
      get: (key: string) => barConfigValues[key],
      getAsPropertyId: () => undefined,
      getDisplayName: (id: string) => id.replace(/^note\./, ''),
    })
    Reflect.set(barView, 'data', sampleData)

    Reflect.set(pieView, 'config', {
      get: (key: string) => pieConfigValues[key],
      getAsPropertyId: () => undefined,
      getDisplayName: (id: string) => id.replace(/^note\./, ''),
    })
    Reflect.set(pieView, 'data', sampleData)

    barView.onDataUpdated()
    pieView.onDataUpdated()

    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy.mock.calls[0]?.[1]).toBe('Ocean Dark')
    expect(spy.mock.calls[1]?.[1]).toBe('Brand Light')
  })
})
