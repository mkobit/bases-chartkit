import { describe, it, expect, mock, spyOn, beforeAll, afterAll, afterEach } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import type { BarChartView as BarChartViewType } from '../../src/views/bar-chart-view'
import type { BaseChartView as BaseChartViewType } from '../../src/views/base-chart-view'
import type {
  ChartModal as ChartModalType,
  openChartFullscreenModal as openChartFullscreenModalType,
} from '../../src/views/chart-modal'

interface MockDomElement {
  readonly id: string
  readonly className: string
  readonly textContent: string
  readonly style: Record<string, string>
  readonly classList: {
    readonly add: (...cls: string[]) => void
    readonly remove: (...cls: string[]) => void
    readonly contains: (cls: string) => boolean
  }
  readonly addClass: (...cls: string[]) => void
  readonly empty: () => void
  readonly createDiv: (opts?: { readonly cls?: string }) => MockDomElement
  readonly setText: (text: string) => void
  readonly setAttribute: (name: string, value: string) => void
  readonly removeAttribute: (name: string) => void
  readonly getAttribute: (name: string) => string | null
  readonly findByClass: (cls: string) => MockDomElement | undefined
}

function createMockElement(cls = ''): MockDomElement {
  let classes: readonly string[] = cls ? cls.split(/\s+/).filter(Boolean) : []
  let text = ''
  let idValue = ''
  let attributes: readonly (readonly [string, string])[] = []
  let children: readonly MockDomElement[] = []

  const el: MockDomElement = {
    get id() {
      return idValue
    },
    className: cls,
    get textContent() {
      return text
    },
    style: {},
    classList: {
      add: (...nextClasses: string[]) => {
        classes = [...classes, ...nextClasses.filter(c => !classes.includes(c))]
      },
      remove: (...targetClasses: string[]) => {
        classes = classes.filter(c => !targetClasses.includes(c))
      },
      contains: (c: string) => classes.includes(c),
    },
    addClass: (...nextClasses: string[]) => {
      el.classList.add(...nextClasses)
    },
    empty: () => {
      children = []
      text = ''
    },
    createDiv: (opts?: { readonly cls?: string }) => {
      const child = createMockElement(opts?.cls ?? '')
      children = [...children, child]
      return child
    },
    setText: (nextText: string) => {
      text = nextText
    },
    setAttribute: (name: string, value: string) => {
      attributes = [...attributes.filter(([key]) => key !== name), [name, value]]
      if (name === 'id') {
        idValue = value
      }
    },
    removeAttribute: (name: string) => {
      attributes = attributes.filter(([key]) => key !== name)
      if (name === 'id') {
        idValue = ''
      }
    },
    getAttribute: (name: string) => attributes.find(([key]) => key === name)?.[1] ?? null,
    findByClass: (targetClass: string): MockDomElement | undefined => {
      if (el.classList.contains(targetClass)) {
        return el
      }
      return children.map(child => child.findByClass(targetClass)).find(Boolean)
    },
  }

  return el
}

class MockBasesView {
  config: {
    get: (key: string) => unknown
    getAsPropertyId: (key: string) => BasesPropertyId | undefined
    getDisplayName: (id: string) => string
  } = {
    get: () => undefined,
    getAsPropertyId: key => {
      const val = this.config.get(key)
      if (typeof val !== 'string') {
        return undefined
      }
      const match = this.data.properties.find(prop => prop === val)
      return match
    },
    getDisplayName: (id: string) => id.replace(/^note\./, ''),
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

let openedModals: readonly { readonly contentEl: MockDomElement; readonly onOpen: () => void }[] =
  []

class MockModal {
  contentEl: MockDomElement = createMockElement()

  open(): void {
    openedModals = [...openedModals, this]
    this.onOpen()
  }

  onOpen(): void {
    // Overridden by subclasses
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
  Modal: MockModal,
  Notice: class {},
  Platform: { isMobile: false },
  PluginSettingTab: class {},
  Setting: class {},
  parseYaml,
}))

let BarChartView: typeof BarChartViewType
let BaseChartView: typeof BaseChartViewType
let ChartModal: typeof ChartModalType
let openChartFullscreenModal: typeof openChartFullscreenModalType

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

function makeScrollElStub(): any {
  return createMockElement()
}

function makeAppStub(): any {
  return {}
}

function makeMockChart(): any {
  return {
    setOption: () => undefined,
    clear: () => undefined,
    dispose: () => undefined,
    resize: () => undefined,
    on: () => undefined,
  }
}

function configureView(
  view: any,
  configMap: Readonly<Record<string, unknown>>,
  data?: { readonly data: readonly unknown[]; readonly properties: readonly BasesPropertyId[] },
): void {
  Reflect.set(view, 'config', {
    get: (key: string) => configMap[key],
    getAsPropertyId: (key: string) => {
      const val = configMap[key]
      if (typeof val !== 'string') {
        return undefined
      }
      return data?.properties.find(prop => prop === val)
    },
    getDisplayName: (id: string) => id.replace(/^note\./, ''),
  })
  if (data) {
    Reflect.set(view, 'data', data)
  }
}

describe('Chart accessibility', () => {
  const hadActiveDocument = 'activeDocument' in globalThis
  const previousActiveDocument: unknown = Reflect.get(globalThis, 'activeDocument')
  const hadActiveWindow = 'activeWindow' in globalThis
  const previousActiveWindow: unknown = Reflect.get(globalThis, 'activeWindow')
  const hadWindow = 'window' in globalThis
  const previousWindow: unknown = Reflect.get(globalThis, 'window')
  let initSpy: { mockRestore: () => void } | null = null
  let hadModalOpen = false
  let previousModalOpen: unknown = undefined

  beforeAll(async () => {
    const i18nMod = await import('../../src/lang/i18n')
    await i18nMod.initializeI18n()
    const baseMod = await import('../../src/views/base-chart-view')
    BaseChartView = baseMod.BaseChartView
    const barMod = await import('../../src/views/bar-chart-view')
    BarChartView = barMod.BarChartView
    const modalMod = await import('../../src/views/chart-modal')
    ChartModal = modalMod.ChartModal
    openChartFullscreenModal = modalMod.openChartFullscreenModal

    hadModalOpen = 'open' in ChartModal.prototype
    previousModalOpen = Reflect.get(ChartModal.prototype, 'open')
    Reflect.set(ChartModal.prototype, 'open', function (this: any) {
      this.contentEl = createMockElement()
      openedModals = [...openedModals, this]
      this.onOpen()
    })

    if (!hadActiveDocument) {
      Reflect.set(globalThis, 'activeDocument', {
        body: { classList: { contains: () => false } },
      })
    }
    if (!hadActiveWindow) {
      Reflect.set(globalThis, 'activeWindow', {
        innerWidth: 1280,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })
    }
    if (!hadWindow) {
      Reflect.set(globalThis, 'window', {
        requestAnimationFrame: (cb: () => void) => {
          cb()
          return 1
        },
      })
    }
  })

  afterEach(() => {
    initSpy?.mockRestore()
    initSpy = null
    openedModals = []
  })

  afterAll(() => {
    if (!hadModalOpen) {
      Reflect.deleteProperty(ChartModal.prototype, 'open')
    } else {
      Reflect.set(ChartModal.prototype, 'open', previousModalOpen)
    }
    if (!hadActiveDocument) {
      Reflect.deleteProperty(globalThis, 'activeDocument')
    } else {
      Reflect.set(globalThis, 'activeDocument', previousActiveDocument)
    }
    if (!hadActiveWindow) {
      Reflect.deleteProperty(globalThis, 'activeWindow')
    } else {
      Reflect.set(globalThis, 'activeWindow', previousActiveWindow)
    }
    if (!hadWindow) {
      Reflect.deleteProperty(globalThis, 'window')
    } else {
      Reflect.set(globalThis, 'window', previousWindow)
    }
  })

  describe('BarChartView embedded mode', () => {
    it('sets default accessible role and name on construction', () => {
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
      expect(view.chartEl.getAttribute('role')).toBe('img')
      expect(view.chartEl.getAttribute('aria-label')).toBe('Bar chart')
    })

    it('uses title and description with bar chart summary when available', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      configureView(
        view,
        {
          xAxisProp: 'note.country',
          yAxisProp: 'note.gdp',
          title: 'Country GDP Comparison',
          description: 'Total GDP per country in USD billions',
        },
        {
          data: [
            { note: { country: 'USA', gdp: 25000 } },
            { note: { country: 'Japan', gdp: 4200 } },
            { note: { country: 'Germany', gdp: 4100 } },
          ],
          properties: ['note.country', 'note.gdp'],
        },
      )

      view.onDataUpdated()

      expect(view.chartEl.getAttribute('role')).toBe('img')
      expect(view.chartEl.getAttribute('aria-label')).toBe('Country GDP Comparison')
      const summaryId = view.chartEl.getAttribute('aria-describedby')
      expect(summaryId).toBeTruthy()
      expect(view.summaryEl.id).toBe(summaryId)
      expect(view.summaryEl.classList.contains('bases-chart-sr-only')).toBe(true)
      expect(view.summaryEl.textContent).toBe(
        'Total GDP per country in USD billions. Bar chart of gdp by country, 3 categories.',
      )
    })

    it('falls back to Bar chart name and axis/count summary when title and description are absent', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      configureView(
        view,
        {
          xAxisProp: 'note.month',
          yAxisProp: 'note.revenue',
          xAxisLabel: 'Month',
          yAxisLabel: 'Revenue',
          flipAxis: true,
        },
        {
          data: [{ note: { month: 'January', revenue: 1200 } }],
          properties: ['note.month', 'note.revenue'],
        },
      )

      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Bar chart')
      expect(view.summaryEl.textContent).toBe('Bar chart of Revenue by Month, 1 category.')
    })

    it('updates accessible name and summary when config or data updates', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      configureView(
        view,
        {
          xAxisProp: 'note.team',
          yAxisProp: 'note.points',
          title: 'Sprint 1',
        },
        {
          data: [{ note: { team: 'Alpha', points: 10 } }, { note: { team: 'Beta', points: 20 } }],
          properties: ['note.team', 'note.points'],
        },
      )
      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Sprint 1')
      expect(view.summaryEl.textContent).toBe('Bar chart of points by team, 2 categories.')

      configureView(
        view,
        {
          xAxisProp: 'note.team',
          yAxisProp: 'note.points',
          title: 'Sprint 2',
          description: 'Updated sprint velocity.',
        },
        {
          data: [
            { note: { team: 'Alpha', points: 15 } },
            { note: { team: 'Beta', points: 22 } },
            { note: { team: 'Gamma', points: 18 } },
          ],
          properties: ['note.team', 'note.points'],
        },
      )
      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Sprint 2')
      expect(view.summaryEl.textContent).toBe(
        'Updated sprint velocity. Bar chart of points by team, 3 categories.',
      )
    })

    it('announces empty bar chart summary when axes are not configured', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Bar chart')
      expect(view.summaryEl.textContent).toBe('Bar chart with no data.')
    })
  })

  describe('BaseChartView default accessibility', () => {
    it('clears aria-describedby when summary is removed on update', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())

      class GenericTestChartView extends BaseChartView {
        readonly type = 'generic-test-chart'
        protected getChartOption(): EChartsOption {
          return { series: [{ type: 'line', data: [1, 2] }] }
        }
      }

      const view: any = new GenericTestChartView(
        makeControllerStub(),
        makeScrollElStub(),
        makePluginStub(),
      )

      configureView(view, { title: 'Trend', description: 'Weekly trend' })
      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Trend')
      expect(view.chartEl.getAttribute('aria-describedby')).toBe(view.summaryEl.id)
      expect(view.summaryEl.textContent).toBe('Weekly trend')

      configureView(view, {})
      view.onDataUpdated()

      expect(view.chartEl.getAttribute('aria-label')).toBe('Chart')
      expect(view.chartEl.getAttribute('aria-describedby')).toBeNull()
      expect(view.summaryEl.textContent).toBe('')
    })
  })

  describe('Fullscreen ChartModal mode', () => {
    it('propagates bar chart accessible name and summary into fullscreen modal', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      configureView(
        view,
        {
          xAxisProp: 'note.country',
          yAxisProp: 'note.gdp',
          title: 'Fullscreen GDP',
          description: 'Annual GDP comparison',
        },
        {
          data: [
            { note: { country: 'USA', gdp: 25000 } },
            { note: { country: 'Japan', gdp: 4200 } },
          ],
          properties: ['note.country', 'note.gdp'],
        },
      )

      view.openFullScreen()

      expect(openedModals).toHaveLength(1)
      const modal = openedModals[0]
      const modalChartEl = modal?.contentEl.findByClass('bases-echarts')
      const modalSummaryEl = modal?.contentEl.findByClass('bases-chart-sr-only')

      expect(modalChartEl).toBeDefined()
      expect(modalSummaryEl).toBeDefined()
      expect(modalChartEl?.getAttribute('role')).toBe('img')
      expect(modalChartEl?.getAttribute('aria-label')).toBe('Fullscreen GDP')
      expect(modalChartEl?.getAttribute('aria-describedby')).toBe(modalSummaryEl?.id ?? null)
      expect(modalSummaryEl?.textContent).toBe(
        'Annual GDP comparison. Bar chart of gdp by country, 2 categories.',
      )
    })

    it('derives accessible name and description from EChartsOption title when ChartModal is opened directly', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      openChartFullscreenModal(
        makeAppStub(),
        {
          title: { text: 'Direct Modal Title', subtext: 'Direct Modal Subtext' },
          series: [{ type: 'bar', data: [10, 20] }],
        },
        'default',
      )

      expect(openedModals).toHaveLength(1)
      const modal = openedModals[0]
      const modalChartEl = modal?.contentEl.findByClass('bases-echarts')
      const modalSummaryEl = modal?.contentEl.findByClass('bases-chart-sr-only')

      expect(modalChartEl?.getAttribute('role')).toBe('img')
      expect(modalChartEl?.getAttribute('aria-label')).toBe('Direct Modal Title')
      expect(modalChartEl?.getAttribute('aria-describedby')).toBe(modalSummaryEl?.id ?? null)
      expect(modalSummaryEl?.textContent).toBe('Direct Modal Subtext')
    })

    it('falls back to default chart name when ChartModal has no title or accessibility metadata', () => {
      initSpy = spyOn(echarts, 'init').mockReturnValue(makeMockChart())
      new ChartModal(makeAppStub(), { series: [{ type: 'bar', data: [10] }] }).open()

      expect(openedModals).toHaveLength(1)
      const modal = openedModals[0]
      const modalChartEl = modal?.contentEl.findByClass('bases-echarts')
      const modalSummaryEl = modal?.contentEl.findByClass('bases-chart-sr-only')

      expect(modalChartEl?.getAttribute('role')).toBe('img')
      expect(modalChartEl?.getAttribute('aria-label')).toBe('Chart')
      expect(modalChartEl?.getAttribute('aria-describedby')).toBeNull()
      expect(modalSummaryEl?.textContent).toBe('')
    })
  })
})
