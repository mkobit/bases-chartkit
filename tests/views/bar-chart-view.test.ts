import { describe, it, expect, mock, spyOn, beforeAll, afterAll, afterEach } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import * as echarts from 'echarts'
import type { BasesPropertyId } from 'obsidian'
import type { BarChartView as BarChartViewType } from '../../src/views/bar-chart-view'

interface MockDomElement {
  readonly className: string
  readonly getText: () => string
  readonly style: Record<string, string>
  readonly classList: {
    readonly add: (...cls: string[]) => void
    readonly remove: (...cls: string[]) => void
    readonly contains: (cls: string) => boolean
  }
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
  Modal: class {},
  Notice: MockNotice,
  Platform: { isMobile: false },
  PluginSettingTab: class {},
  Setting: class {},
  parseYaml,
}))

let BarChartView: typeof BarChartViewType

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

function configureBarView(
  view: any,
  configMap: Readonly<Record<string, unknown>>,
  data?: {
    readonly data: readonly unknown[]
    readonly properties: readonly BasesPropertyId[]
  },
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
  if (data !== undefined) {
    Reflect.set(view, 'data', data)
  }
}

describe('BarChartView empty and missing configuration states', () => {
  const hadActiveDocument = 'activeDocument' in globalThis
  const previousActiveDocument: unknown = Reflect.get(globalThis, 'activeDocument')
  let initSpy: { mockRestore: () => void } | null = null

  beforeAll(async () => {
    const viewMod = await import('../../src/views/bar-chart-view')
    BarChartView = viewMod.BarChartView
    const i18nMod = await import('../../src/lang/i18n')
    await i18nMod.initializeI18n()

    if (!hadActiveDocument) {
      Reflect.set(globalThis, 'activeDocument', {
        body: { classList: { contains: () => false } },
      })
    }
  })

  afterEach(() => {
    initSpy?.mockRestore()
    initSpy = null
    noticeMessages = []
  })

  afterAll(() => {
    if (!hadActiveDocument) {
      Reflect.deleteProperty(globalThis, 'activeDocument')
    } else {
      Reflect.set(globalThis, 'activeDocument', previousActiveDocument)
    }
  })

  it.each([
    {
      name: 'both X-axis and Y-axis properties are missing',
      config: {},
      expectedMessage: 'Select X-axis and Y-axis properties to render this bar chart.',
    },
    {
      name: 'X-axis property is missing',
      config: { yAxisProp: 'note.count' },
      expectedMessage: 'Select an X-axis property to render this bar chart.',
    },
    {
      name: 'Y-axis property is missing',
      config: { xAxisProp: 'note.category' },
      expectedMessage: 'Select a Y-axis property to render this bar chart.',
    },
    {
      name: 'axis properties are whitespace-only strings',
      config: { xAxisProp: '   ', yAxisProp: '' },
      expectedMessage: 'Select X-axis and Y-axis properties to render this bar chart.',
    },
  ])(
    'explains missing configuration when $name without initializing ECharts',
    ({ config, expectedMessage }) => {
      initSpy = spyOn(echarts, 'init')
      const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

      configureBarView(view, config, {
        data: [{ note: { category: 'Alpha', count: 10 } }],
        properties: ['note.category', 'note.count'],
      })
      view.onDataUpdated()

      expect(initSpy).not.toHaveBeenCalled()
      expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(true)
      const statusEl: MockDomElement = view.statusEl
      expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(false)
      expect(statusEl.classList.contains('bases-echarts-prompt')).toBe(true)
      expect(statusEl.classList.contains('bases-echarts-error')).toBe(false)
      expect(statusEl.getText()).toBe(expectedMessage)
    },
  )

  it('explains empty results when query returns zero rows', () => {
    initSpy = spyOn(echarts, 'init')
    const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())

    configureBarView(
      view,
      { xAxisProp: 'note.category', yAxisProp: 'note.count' },
      {
        data: [],
        properties: ['note.category', 'note.count'],
      },
    )
    view.onDataUpdated()

    expect(initSpy).not.toHaveBeenCalled()
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(true)
    const statusEl: MockDomElement = view.statusEl
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(false)
    expect(statusEl.classList.contains('bases-echarts-prompt')).toBe(true)
    expect(statusEl.getText()).toBe('No matching notes found for this bar chart.')
  })

  it('clears the prompt when valid data renders and restores it if data later becomes empty', () => {
    let hiddenDuringSetOption = true
    const setOptionMock = mock(() => {
      hiddenDuringSetOption = view.chartEl.classList.contains('bases-echarts-hidden')
    })
    const clearMock = mock(() => undefined)
    const mockChart: any = {
      setOption: setOptionMock,
      clear: clearMock,
      dispose: () => undefined,
      resize: () => undefined,
      on: () => undefined,
    }
    initSpy = spyOn(echarts, 'init').mockReturnValue(mockChart)

    const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
    const statusEl: MockDomElement = view.statusEl

    // 1. Missing configuration shows prompt
    configureBarView(view, {}, { data: [], properties: [] })
    view.onDataUpdated()
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(false)
    expect(statusEl.getText()).toBe('Select X-axis and Y-axis properties to render this bar chart.')

    // 2. Valid configuration and data clears prompt and renders chart
    configureBarView(
      view,
      { xAxisProp: 'note.category', yAxisProp: 'note.count' },
      {
        data: [{ note: { category: 'Alpha', count: 10 } }],
        properties: ['note.category', 'note.count'],
      },
    )
    view.onDataUpdated()

    expect(initSpy).toHaveBeenCalledTimes(1)
    expect(hiddenDuringSetOption).toBe(false)
    expect(setOptionMock).toHaveBeenCalledTimes(1)
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(true)
    expect(statusEl.getText()).toBe('')
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(false)

    // 3. Subsequent empty query clears chart and shows empty-data prompt
    configureBarView(
      view,
      { xAxisProp: 'note.category', yAxisProp: 'note.count' },
      {
        data: [],
        properties: ['note.category', 'note.count'],
      },
    )
    view.onDataUpdated()

    expect(clearMock).toHaveBeenCalledTimes(1)
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(true)
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(false)
    expect(statusEl.getText()).toBe('No matching notes found for this bar chart.')

    // 4. Restoring valid rows clears prompt and renders chart again
    configureBarView(
      view,
      { xAxisProp: 'note.category', yAxisProp: 'note.count' },
      {
        data: [{ note: { category: 'Beta', count: 20 } }],
        properties: ['note.category', 'note.count'],
      },
    )
    view.onDataUpdated()

    expect(setOptionMock).toHaveBeenCalledTimes(2)
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(true)
    expect(statusEl.getText()).toBe('')
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(false)
  })

  it('reports a render failure inline and renders again after the options are corrected', () => {
    const failure = mock(() => {
      throw new Error('Invalid axis index')
    })
    const render = mock(() => undefined)
    const failedChart: any = { setOption: failure, dispose: () => undefined, on: () => undefined }
    const recoveredChart: any = { setOption: render, dispose: () => undefined, on: () => undefined }
    initSpy = spyOn(echarts, 'init')
      .mockReturnValueOnce(failedChart)
      .mockReturnValueOnce(recoveredChart)

    const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
    const statusEl: MockDomElement = view.statusEl
    const config = { xAxisProp: 'note.category', yAxisProp: 'note.count' }
    const data = {
      data: [{ note: { category: 'Alpha', count: 10 } }],
      properties: ['note.category', 'note.count'],
    } satisfies Parameters<typeof configureBarView>[2]

    configureBarView(view, { ...config, echartsOption: { yAxis: [] } }, data)
    view.onDataUpdated()
    expect(statusEl.getText()).toBe('Failed to render ECharts option: Invalid axis index')
    expect(statusEl.classList.contains('bases-echarts-error')).toBe(true)
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(true)

    configureBarView(view, config, data)
    view.onDataUpdated()
    expect(render).toHaveBeenCalledTimes(1)
    expect(statusEl.classList.contains('bases-echarts-hidden')).toBe(true)
    expect(view.chartEl.classList.contains('bases-echarts-hidden')).toBe(false)
  })

  it('surfaces a non-blocking warning notice for malformed or non-object echartsOption without blocking render', () => {
    const setOptionMock = mock(() => undefined)
    const mockChart: any = {
      setOption: setOptionMock,
      clear: () => undefined,
      dispose: () => undefined,
      resize: () => undefined,
      on: () => undefined,
    }
    initSpy = spyOn(echarts, 'init').mockReturnValue(mockChart)

    const view: any = new BarChartView(makeControllerStub(), makeScrollElStub(), makePluginStub())
    const sampleData = {
      data: [{ note: { category: 'Alpha', count: 10 } }],
      properties: ['note.category', 'note.count'] as const,
    }

    // 1. Invalid JSON surfaces a warning notice and still renders the chart
    configureBarView(
      view,
      {
        xAxisProp: 'note.category',
        yAxisProp: 'note.count',
        echartsOption: '{ invalid json',
      },
      sampleData,
    )
    view.onDataUpdated()

    expect(setOptionMock).toHaveBeenCalledTimes(1)
    expect(noticeMessages).toHaveLength(1)
    expect(noticeMessages[0]).toStartWith('Invalid JSON in echartsOption: ')

    // 2. Re-rendering with the same invalid JSON does not repeat the notice
    view.onDataUpdated()
    expect(setOptionMock).toHaveBeenCalledTimes(2)
    expect(noticeMessages).toHaveLength(1)

    // 3. Switching to a non-object override surfaces the non-object warning
    configureBarView(
      view,
      {
        xAxisProp: 'note.category',
        yAxisProp: 'note.count',
        echartsOption: '[1, 2, 3]',
      },
      sampleData,
    )
    view.onDataUpdated()

    expect(setOptionMock).toHaveBeenCalledTimes(3)
    expect(noticeMessages).toHaveLength(2)
    expect(noticeMessages[1]).toBe('echartsOption must be a JSON object.')

    // 4. Fixing the override clears the error state so a later invalid override warns again
    configureBarView(
      view,
      {
        xAxisProp: 'note.category',
        yAxisProp: 'note.count',
        echartsOption: '{"title":{"text":"Custom"}}',
      },
      sampleData,
    )
    view.onDataUpdated()
    expect(noticeMessages).toHaveLength(2)

    configureBarView(
      view,
      {
        xAxisProp: 'note.category',
        yAxisProp: 'note.count',
        echartsOption: '[1, 2, 3]',
      },
      sampleData,
    )
    view.onDataUpdated()
    expect(noticeMessages).toHaveLength(3)
    expect(noticeMessages[2]).toBe('echartsOption must be a JSON object.')
  })
})
