import { describe, it, expect, mock, spyOn, beforeAll, afterAll, afterEach } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import * as echarts from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import type { BarChartView as BarChartViewType } from '../../src/views/bar-chart-view'
import type { LineChartView as LineChartViewType } from '../../src/views/line-chart-view'

const CHART_HEIGHT = 400

interface MockDomElement {
  readonly className: string
  readonly clientWidth: number
  readonly clientHeight: number
  readonly setWidth: (width: number) => void
  readonly setHeight: (height: number) => void
  readonly style: Record<string, string>
  readonly classList: {
    readonly add: (cls: string) => void
    readonly remove: (cls: string) => void
    readonly contains: (cls: string) => boolean
  }
  readonly createDiv: (opts?: { readonly cls?: string }) => MockDomElement
  readonly setText: (text: string) => void
  readonly setAttribute: (name: string, value: string) => void
  readonly removeAttribute: (name: string) => void
  readonly addEventListener: () => void
  readonly removeEventListener: () => void
}

function createMockElement(cls = '', initialWidth = 800): MockDomElement {
  let classes: readonly string[] = cls ? cls.split(/\s+/).filter(Boolean) : []
  let width = initialWidth
  let height = CHART_HEIGHT
  const el: MockDomElement = {
    className: cls,
    get clientWidth(): number {
      return width
    },
    setWidth: (nextWidth: number) => {
      width = nextWidth
    },
    get clientHeight(): number {
      return height
    },
    setHeight: (nextHeight: number) => {
      height = nextHeight
    },
    style: {},
    classList: {
      add: (c: string) => {
        if (!classes.includes(c)) {
          classes = [...classes, c]
        }
      },
      remove: (c: string) => {
        classes = classes.filter(item => item !== c)
      },
      contains: (c: string) => classes.includes(c),
    },
    createDiv: (opts?: { readonly cls?: string }) =>
      createMockElement(opts?.cls ?? '', initialWidth),
    setText: () => undefined,
    setAttribute: () => undefined,
    removeAttribute: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }
  return el
}

class MockBasesView {
  config: {
    get: (key: string) => unknown
    getAsPropertyId: () => undefined
    getDisplayName: (id: string) => string
  } = {
    get: () => undefined,
    getAsPropertyId: () => undefined,
    getDisplayName: (id: string) => id,
  }

  allProperties: BasesPropertyId[] = []
  data: {
    data: readonly unknown[]
    properties: BasesPropertyId[]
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

  registerDomEvent(): void {
    // no-op for unit tests
  }

  registerEvent(): void {
    // no-op for unit tests
  }

  setConfigGetter(getter: (key: string) => unknown): void {
    this.config = {
      ...this.config,
      get: getter,
    }
  }

  setAllProperties(properties: BasesPropertyId[]): void {
    this.allProperties = properties
  }

  setData(data: { data: readonly unknown[]; properties: BasesPropertyId[] }): void {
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

let BarChartView: typeof BarChartViewType
let LineChartView: typeof LineChartViewType

function makePluginStub(): any {
  return {
    settings: {
      defaultHeight: '400px',
      selectedTheme: 'default',
      customThemes: [],
      upColor: '#14b143',
      downColor: '#ef232a',
    },
    registerChartView: () => undefined,
    unregisterChartView: () => undefined,
    setActiveChartView: () => undefined,
  }
}

function makeControllerStub(): any {
  return {}
}

function makeScrollElStub(initialWidth = 800): any {
  return createMockElement('', initialWidth)
}

function makeConfigMap(
  overrides: Readonly<Record<string, unknown>> = {},
): (key: string) => unknown {
  const base: Readonly<Record<string, unknown>> = {
    xAxisProp: 'category',
    yAxisProp: 'value',
    seriesProp: 'series',
    showLegend: true,
    ...overrides,
  }
  return (key: string) => base[key]
}

const SAMPLE_DATA = [
  { category: 'Alpha', value: 10, series: 'SeriesA' },
  { category: 'Alpha', value: 15, series: 'SeriesB' },
  { category: 'Beta', value: 20, series: 'SeriesA' },
  { category: 'Beta', value: 25, series: 'SeriesB' },
  { category: 'Gamma', value: 30, series: 'SeriesA' },
  { category: 'Gamma', value: 35, series: 'SeriesB' },
]

const MEDIUM_LABEL_DATA = [
  { category: 'Category 01', value: 10, series: 'SeriesA' },
  { category: 'Category 02', value: 20, series: 'SeriesA' },
  { category: 'Category 03', value: 30, series: 'SeriesA' },
  { category: 'Category 04', value: 40, series: 'SeriesA' },
  { category: 'Category 05', value: 50, series: 'SeriesA' },
  { category: 'Category 06', value: 60, series: 'SeriesA' },
]

function waitMs(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms)
  })
}

function createTrackedChart(width = 800) {
  const realChart = echarts.init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width,
    height: CHART_HEIGHT,
  })
  const setOptionSpy = spyOn(realChart, 'setOption')
  const resizeSpy = spyOn(realChart, 'resize')
  return {
    chart: realChart,
    setOptionSpy,
    resizeSpy,
  }
}

function getXAxisRotate(chart: echarts.ECharts): unknown {
  const option = chart.getOption()
  const xAxis = Array.isArray(option['xAxis']) ? option['xAxis'][0] : option['xAxis']
  return xAxis?.axisLabel?.rotate
}

function prepareViewForLifecycle(view: any): void {
  // Another test file in the same Bun process may have loaded BaseChartView
  // against a minimal BasesView mock without Component/app methods.
  if (typeof view.registerDomEvent !== 'function') {
    Reflect.set(view, 'registerDomEvent', () => undefined)
  }
  if (typeof view.registerEvent !== 'function') {
    Reflect.set(view, 'registerEvent', () => undefined)
  }
  if (!view.app?.workspace?.on) {
    Reflect.set(view, 'app', {
      workspace: {
        on: () => ({}),
        openLinkText: () => Promise.resolve(),
        trigger: () => undefined,
      },
    })
  }
}

describe('BaseChartView pane resize recalculation', () => {
  const hadActiveDocument = 'activeDocument' in global
  const previousActiveDocument: unknown = Reflect.get(global, 'activeDocument')
  let initSpy: { mockRestore: () => void } | null = null

  beforeAll(async () => {
    const barMod = await import('../../src/views/bar-chart-view')
    const lineMod = await import('../../src/views/line-chart-view')
    BarChartView = barMod.BarChartView
    LineChartView = lineMod.LineChartView
    const i18nMod = await import('../../src/lang/i18n')
    await i18nMod.initializeI18n()
    if (!hadActiveDocument) {
      Reflect.set(global, 'activeDocument', {
        body: { classList: { contains: () => false } },
      })
    }
  })

  afterEach(() => {
    initSpy?.mockRestore()
    initSpy = null
  })

  afterAll(() => {
    if (!hadActiveDocument) {
      Reflect.deleteProperty(global, 'activeDocument')
    } else {
      Reflect.set(global, 'activeDocument', previousActiveDocument)
    }
  })

  it('recalculates BarChartView label layout across wide and narrow pane resizes', async () => {
    const tracked = createTrackedChart(800)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)

    const view: any = new BarChartView(
      makeControllerStub(),
      makeScrollElStub(800),
      makePluginStub(),
    )
    const containerEl: MockDomElement = view.containerEl

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: SAMPLE_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()

    expect(getXAxisRotate(tracked.chart)).toBe(0)
    expect(tracked.chart.getOption()['dataZoom']).toEqual([])

    containerEl.setWidth(400)
    view.onResize()
    await waitMs(130)

    expect(getXAxisRotate(tracked.chart)).toBe(45)
    expect(tracked.chart.getOption()['dataZoom']).toHaveLength(2)

    containerEl.setWidth(800)
    view.onResize()
    await waitMs(130)

    expect(getXAxisRotate(tracked.chart)).toBe(0)
    expect(tracked.chart.getOption()['dataZoom']).toEqual([])

    view.onunload()
  })

  it('recalculates LineChartView label layout across wide and narrow pane resizes', async () => {
    const tracked = createTrackedChart(800)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)

    const view: any = new LineChartView(
      makeControllerStub(),
      makeScrollElStub(800),
      makePluginStub(),
    )
    const containerEl: MockDomElement = view.containerEl

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: SAMPLE_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()

    expect(getXAxisRotate(tracked.chart)).toBe(0)

    containerEl.setWidth(420)
    view.onResize()
    await waitMs(130)

    expect(getXAxisRotate(tracked.chart)).toBe(45)

    containerEl.setWidth(850)
    view.onResize()
    await waitMs(130)

    expect(getXAxisRotate(tracked.chart)).toBe(0)

    view.onunload()
  })

  it('recalculates label rotation on meaningful width change even without crossing 600px', async () => {
    const tracked = createTrackedChart(1100)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)

    const view: any = new BarChartView(
      makeControllerStub(),
      makeScrollElStub(1100),
      makePluginStub(),
    )
    const containerEl: MockDomElement = view.containerEl

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: MEDIUM_LABEL_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()

    expect(getXAxisRotate(tracked.chart)).toBe(0)

    containerEl.setWidth(620)
    view.onResize()
    await waitMs(130)

    expect(getXAxisRotate(tracked.chart)).toBe(45)

    view.onunload()
  })

  it('removes the zoom slider in a low chart and shows it again in a higher one', async () => {
    const tracked = createTrackedChart(500)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)
    const view: any = new BarChartView(
      makeControllerStub(),
      makeScrollElStub(500),
      makePluginStub(),
    )
    const chartEl: MockDomElement = view.chartEl
    const getZoomTypes = (): readonly unknown[] => {
      const zooms: unknown = tracked.chart.getOption()['dataZoom']
      return Array.isArray(zooms) ? zooms.map((zoom: { readonly type: unknown }) => zoom.type) : []
    }

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: SAMPLE_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()
    expect(getZoomTypes()).toEqual(['slider', 'inside'])

    chartEl.setHeight(319)
    view.onResize()
    await waitMs(130)
    expect(getZoomTypes()).toEqual(['inside'])

    chartEl.setHeight(320)
    view.onResize()
    await waitMs(130)
    expect(getZoomTypes()).toEqual(['slider', 'inside'])

    view.onunload()
  })

  it('preserves legend selection and dataZoom state across resize recalculation', async () => {
    const tracked = createTrackedChart(500)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)

    const view: any = new BarChartView(
      makeControllerStub(),
      makeScrollElStub(500),
      makePluginStub(),
    )
    const containerEl: MockDomElement = view.containerEl

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: SAMPLE_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()

    tracked.chart.dispatchAction({ type: 'legendUnSelect', name: 'SeriesA' })
    tracked.chart.dispatchAction({ type: 'dataZoom', start: 25, end: 75 })

    containerEl.setWidth(360)
    view.onResize()
    await waitMs(130)

    const afterNarrowResize = tracked.chart.getOption()
    const legendList = Array.isArray(afterNarrowResize['legend'])
      ? afterNarrowResize['legend']
      : [afterNarrowResize['legend']]
    expect(legendList[0]?.selected).toEqual({ SeriesA: false, SeriesB: true })

    const dzList = Array.isArray(afterNarrowResize['dataZoom'])
      ? afterNarrowResize['dataZoom']
      : [afterNarrowResize['dataZoom']]
    expect(dzList[0]?.start).toBe(25)
    expect(dzList[0]?.end).toBe(75)

    containerEl.setWidth(800)
    view.onResize()
    await waitMs(130)

    const afterWideResize = tracked.chart.getOption()
    const wideLegendList = Array.isArray(afterWideResize['legend'])
      ? afterWideResize['legend']
      : [afterWideResize['legend']]
    expect(wideLegendList[0]?.selected).toEqual({ SeriesA: false, SeriesB: true })

    view.onunload()
  })

  it('limits repeated work across resize bursts and insignificant width changes', async () => {
    const tracked = createTrackedChart(800)
    initSpy = spyOn(echarts, 'init').mockReturnValue(tracked.chart)

    const view: any = new BarChartView(
      makeControllerStub(),
      makeScrollElStub(800),
      makePluginStub(),
    )
    const containerEl: MockDomElement = view.containerEl

    view.setConfigGetter(makeConfigMap())
    view.setData({ data: SAMPLE_DATA, properties: [] })
    prepareViewForLifecycle(view)
    view.onload()
    view.onDataUpdated()

    expect(tracked.setOptionSpy).toHaveBeenCalledTimes(1)

    // The same size must not draw the chart again, because that restarts a force layout.
    view.onResize()
    await waitMs(130)
    expect(tracked.setOptionSpy).toHaveBeenCalledTimes(1)
    expect(tracked.resizeSpy).toHaveBeenCalledTimes(0)

    // A height-only change resizes the chart without recalculating options.
    const chartEl: MockDomElement = view.chartEl
    chartEl.setHeight(CHART_HEIGHT + 50)
    view.onResize()
    await waitMs(130)
    expect(tracked.setOptionSpy).toHaveBeenCalledTimes(1)
    expect(tracked.resizeSpy).toHaveBeenCalledTimes(1)

    // Tiny width jitter (< 16px, same side of 600px) should not recalculate options.
    containerEl.setWidth(805)
    view.onResize()
    await waitMs(130)
    expect(tracked.setOptionSpy).toHaveBeenCalledTimes(1)
    expect(tracked.resizeSpy).toHaveBeenCalledTimes(2)

    // Rapid burst of meaningful resizes should debounce into a single recalculation.
    containerEl.setWidth(450)
    view.onResize()
    containerEl.setWidth(430)
    view.onResize()
    containerEl.setWidth(400)
    view.onResize()
    await waitMs(130)

    expect(tracked.setOptionSpy).toHaveBeenCalledTimes(2)
    expect(getXAxisRotate(tracked.chart)).toBe(45)

    view.onunload()
  })
})
