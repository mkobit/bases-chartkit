import { describe, it, expect, mock, spyOn, beforeAll, afterEach } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import * as echarts from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import { DEFAULT_MAX_CHART_ROWS } from '../../src/constants'
import type { BarChartView as BarChartViewType } from '../../src/views/bar-chart-view'
import type { ChartModal as ChartModalType } from '../../src/views/chart-modal'
import type { MapChartView as MapChartViewType } from '../../src/views/map-chart-view'
import type { MAX_MAP_FILE_BYTES as MaxMapFileBytesType } from '../../src/views/map-files'

interface MockDomElement {
  readonly className: string
  readonly getText: () => string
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
}

function createMockElement(cls = ''): MockDomElement {
  let classes: readonly string[] = cls ? cls.split(/\s+/).filter(Boolean) : []
  let text = ''
  const el: MockDomElement = {
    className: cls,
    getText: () => text,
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
      classes = [...classes, ...nextClasses.filter(c => !classes.includes(c))]
    },
    empty: () => {
      text = ''
    },
    createDiv: (opts?: { readonly cls?: string }) => createMockElement(opts?.cls ?? ''),
    setText: (nextText: string) => {
      text = nextText
    },
    setAttribute: () => undefined,
    removeAttribute: () => undefined,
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
    getAsPropertyId: () => undefined,
    getDisplayName: (id: string) => id.replace(/^note\./, ''),
  }

  data: {
    data: readonly unknown[]
    properties: readonly BasesPropertyId[]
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

  registerDomEvent(): void {}
  registerEvent(): void {}
}

class MockModal {
  readonly contentEl = createMockElement()
  readonly app: unknown
  constructor(app: unknown) {
    this.app = app
  }
  open(): void {}
  close(): void {}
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

let noticeMessages: readonly string[] = []

class MockNotice {
  constructor(message: string) {
    noticeMessages = [...noticeMessages, message]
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
  Notice: MockNotice,
  Platform: { isMobile: false },
  PluginSettingTab: class {},
  Setting: class {},
  View: class {},
  parseYaml,
}))

let BarChartView: typeof BarChartViewType
let ChartModal: typeof ChartModalType
let MapChartView: typeof MapChartViewType
let MAX_MAP_FILE_BYTES: typeof MaxMapFileBytesType

function makeControllerStub(): any {
  return {}
}

function makeAppStub(): any {
  return {}
}

function makeScrollElStub(): any {
  return createMockElement()
}

function makeChartStub(onSetOption?: (opt: unknown) => void): any {
  return {
    setOption: (opt: unknown) => {
      onSetOption?.(opt)
    },
    resize: () => undefined,
    clear: () => undefined,
    dispose: () => undefined,
    on: () => undefined,
  }
}

function makePluginStub(adapter?: Record<string, unknown>): any {
  return {
    app: {
      vault: {
        adapter: adapter ?? {
          exists: () => Promise.resolve(false),
          stat: () => Promise.resolve(null),
          read: () => Promise.resolve('{}'),
        },
      },
    },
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

describe('View runtime safeguards', () => {
  beforeAll(async () => {
    const i18nModule = await import('../../src/lang/i18n')
    await i18nModule.initializeI18n()
    const barModule = await import('../../src/views/bar-chart-view')
    const modalModule = await import('../../src/views/chart-modal')
    const mapModule = await import('../../src/views/map-chart-view')
    BarChartView = barModule.BarChartView
    ChartModal = modalModule.ChartModal
    MapChartView = mapModule.MapChartView
    MAX_MAP_FILE_BYTES = (await import('../../src/views/map-files')).MAX_MAP_FILE_BYTES
  })

  afterEach(() => {
    noticeMessages = []
  })

  it('caps BaseChartView rows at DEFAULT_MAX_CHART_ROWS and shows non-blocking truncation indicator', () => {
    let setOptionCalls: readonly unknown[] = []
    const initSpy = spyOn(echarts, 'init').mockReturnValue(
      makeChartStub(opt => {
        setOptionCalls = [...setOptionCalls, opt]
      }),
    )

    try {
      const view = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
      const rows = Array.from({ length: DEFAULT_MAX_CHART_ROWS + 25 }, (_, i) => ({
        category: `Cat-${i}`,
        amount: i,
      }))
      Reflect.set(view, 'config', {
        get: (key: string) =>
          key === 'xAxisProp' ? 'category' : key === 'yAxisProp' ? 'amount' : undefined,
        getAsPropertyId: () => undefined,
        getDisplayName: (id: string) => id,
      })
      Reflect.set(view, 'data', { data: rows, properties: [] })

      view.onDataUpdated()

      expect(setOptionCalls).toHaveLength(1)
      const option: any = setOptionCalls[0]
      expect(option?.dataset?.[0]?.source).toHaveLength(DEFAULT_MAX_CHART_ROWS)
      expect(view.noticeEl.classList.contains('bases-echarts-hidden')).toBe(false)
      expect(view.noticeEl.getText()).toContain('5,000')
      expect(view.noticeEl.getText()).toContain('5,025')
    } finally {
      initSpy.mockRestore()
    }
  })

  it('draws the chart and tells the user which option values are not correct', () => {
    const initSpy = spyOn(echarts, 'init').mockReturnValue(makeChartStub(() => undefined))
    let values: Readonly<Record<string, unknown>> = {
      xAxisProp: 'note.category',
      yAxisProp: 'note.amount',
      title: '',
      legendPosition: 'middle',
      xAxisLabelRotate: 'steep',
    }

    try {
      const view = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
      Reflect.set(view, 'config', {
        get: (key: string) => values[key],
        getAsPropertyId: () => undefined,
        getDisplayName: (id: string) => id,
      })
      Reflect.set(view, 'data', {
        data: [{ note: { category: 'A', amount: 1 } }],
        properties: [],
      })

      view.onDataUpdated()
      expect(initSpy).toHaveBeenCalledTimes(1)
      const lines = view.noticeEl.getText().split('\n')
      expect(lines).toHaveLength(2)
      expect(lines[0]).toContain('legendPosition')
      expect(lines[0]).toContain('"middle"')
      expect(lines[1]).toContain('xAxisLabelRotate')

      values = { ...values, legendPosition: 'right', xAxisLabelRotate: 45 }
      view.onDataUpdated()
      expect(view.noticeEl.classList.contains('bases-echarts-hidden')).toBe(true)
    } finally {
      initSpy.mockRestore()
    }
  })

  it('cancels pending requestAnimationFrame in ChartModal when closed before first paint', () => {
    let pendingCallbacks: readonly { readonly id: number; readonly cb: () => void }[] = []
    let nextId = 1
    let cancelledIds: readonly number[] = []
    let addedResizeListeners = 0

    const mockWindow = {
      requestAnimationFrame: (cb: () => void) => {
        const id = nextId
        nextId += 1
        pendingCallbacks = [...pendingCallbacks, { id, cb }]
        return id
      },
      cancelAnimationFrame: (id: number) => {
        cancelledIds = [...cancelledIds, id]
        pendingCallbacks = pendingCallbacks.filter(entry => entry.id !== id)
      },
    }

    const mockActiveWindow = {
      addEventListener: (event: string) => {
        if (event === 'resize') {
          addedResizeListeners += 1
        }
      },
      removeEventListener: () => undefined,
    }

    const previousWindow = Reflect.get(globalThis, 'window')
    const previousActiveWindow = Reflect.get(globalThis, 'activeWindow')
    Reflect.set(globalThis, 'window', mockWindow)
    Reflect.set(globalThis, 'activeWindow', mockActiveWindow)

    const initSpy = spyOn(echarts, 'init').mockReturnValue(makeChartStub())

    try {
      const modal = new ChartModal(makeAppStub(), { series: [] })
      Reflect.set(modal, 'contentEl', createMockElement())
      modal.onOpen()
      modal.onClose()

      for (const entry of pendingCallbacks) {
        entry.cb()
      }

      expect(cancelledIds).toEqual([1])
      expect(initSpy).not.toHaveBeenCalled()
      expect(addedResizeListeners).toBe(0)
    } finally {
      initSpy.mockRestore()
      Reflect.set(globalThis, 'window', previousWindow)
      Reflect.set(globalThis, 'activeWindow', previousActiveWindow)
    }
  })

  it('rejects MapChartView GeoJSON files larger than MAX_MAP_FILE_BYTES without reading them', async () => {
    let readCalled = false
    const plugin = makePluginStub({
      exists: () => Promise.resolve(true),
      stat: () => Promise.resolve({ size: MAX_MAP_FILE_BYTES + 1 }),
      read: () => {
        readCalled = true
        return Promise.resolve('{}')
      },
    })

    const view = new MapChartView(makeControllerStub(), makeScrollElStub(), plugin)
    view.onload()
    Reflect.set(view, 'config', {
      get: (key: string) =>
        key === MapChartView.MAP_FILE_KEY ? 'maps/oversized-test-map.json' : undefined,
      getAsPropertyId: () => undefined,
      getDisplayName: (id: string) => id,
    })
    Reflect.set(view, 'data', { data: [], properties: [] })

    view.onDataUpdated()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    expect(readCalled).toBe(false)
    expect(echarts.getMap('maps/oversized-test-map.json')).toBeUndefined()
    view.onunload()
  })

  it('does not initialize ECharts if MapChartView unloads while GeoJSON read is in flight', async () => {
    let resolveRead: ((content: string) => void) | undefined
    const plugin = makePluginStub({
      exists: () => Promise.resolve(true),
      stat: () => Promise.resolve({ size: 128 }),
      read: () =>
        new Promise<string>(resolve => {
          resolveRead = resolve
        }),
    })

    const initSpy = spyOn(echarts, 'init').mockReturnValue(makeChartStub())

    try {
      const view = new MapChartView(makeControllerStub(), makeScrollElStub(), plugin)
      view.onload()
      Reflect.set(view, 'config', {
        get: (key: string) =>
          key === MapChartView.MAP_FILE_KEY ? 'maps/unload-race-test-map.json' : undefined,
        getAsPropertyId: () => undefined,
        getDisplayName: (id: string) => id,
      })
      Reflect.set(view, 'data', { data: [{ region: 'US', val: 10 }], properties: [] })

      view.onDataUpdated()
      await Promise.resolve()
      await Promise.resolve()

      // Unload before read resolves
      view.onunload()
      resolveRead?.('{"type":"FeatureCollection","features":[]}')
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()

      expect(initSpy).not.toHaveBeenCalled()
    } finally {
      initSpy.mockRestore()
    }
  })

  it('defers BaseChartView rendering while hidden via IntersectionObserver, flushes on visible, and disconnects on unload', () => {
    type ObserverCallback = (entries: readonly { readonly isIntersecting: boolean }[]) => void
    let callbacks: readonly ObserverCallback[] = []
    let disconnected = false

    class MockIntersectionObserver {
      constructor(cb: ObserverCallback) {
        callbacks = [...callbacks, cb]
      }

      observe(): void {}

      disconnect(): void {
        disconnected = true
      }
    }

    const previousObserver = Reflect.get(globalThis, 'IntersectionObserver')
    Reflect.set(globalThis, 'IntersectionObserver', MockIntersectionObserver)

    let setOptionCount = 0
    const initSpy = spyOn(echarts, 'init').mockReturnValue(
      makeChartStub(() => {
        setOptionCount += 1
      }),
    )

    try {
      const view = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
      view.onload()

      Reflect.set(view, 'config', {
        get: (key: string) =>
          key === 'xAxisProp' ? 'category' : key === 'yAxisProp' ? 'amount' : undefined,
        getAsPropertyId: () => undefined,
        getDisplayName: (id: string) => id,
      })
      Reflect.set(view, 'data', {
        data: [{ category: 'A', amount: 10 }],
        properties: [],
      })

      // Mark hidden before data update
      callbacks.forEach(cb => {
        cb([{ isIntersecting: false }])
      })
      view.onDataUpdated()

      expect(initSpy).not.toHaveBeenCalled()
      expect(setOptionCount).toBe(0)

      // Becoming visible flushes the dirty render
      callbacks.forEach(cb => {
        cb([{ isIntersecting: true }])
      })
      expect(initSpy).toHaveBeenCalledTimes(1)
      expect(setOptionCount).toBe(1)

      view.onunload()
      expect(disconnected).toBe(true)
    } finally {
      initSpy.mockRestore()
      Reflect.set(globalThis, 'IntersectionObserver', previousObserver)
    }
  })

  it('defers BaseChartView rendering when container clientWidth is 0 and flushes on non-zero resize', async () => {
    let setOptionCount = 0
    const initSpy = spyOn(echarts, 'init').mockReturnValue(
      makeChartStub(() => {
        setOptionCount += 1
      }),
    )

    try {
      const view = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
      Reflect.set(view.containerEl, 'clientWidth', 0)
      view.onload()

      Reflect.set(view, 'config', {
        get: (key: string) =>
          key === 'xAxisProp' ? 'category' : key === 'yAxisProp' ? 'amount' : undefined,
        getAsPropertyId: () => undefined,
        getDisplayName: (id: string) => id,
      })
      Reflect.set(view, 'data', {
        data: [{ category: 'A', amount: 10 }],
        properties: [],
      })

      view.onDataUpdated()
      expect(initSpy).not.toHaveBeenCalled()
      expect(setOptionCount).toBe(0)

      // Resize container to non-zero width and trigger debounced resize
      Reflect.set(view.containerEl, 'clientWidth', 640)
      view.onResize()
      await new Promise(resolve => setTimeout(resolve, 150))

      expect(initSpy).toHaveBeenCalledTimes(1)
      expect(setOptionCount).toBe(1)
      view.onunload()
    } finally {
      initSpy.mockRestore()
    }
  })
})
