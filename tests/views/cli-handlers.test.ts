import { describe, expect, mock, beforeAll, test } from 'bun:test'
import { parse as parseYaml } from 'yaml'
import { z } from 'zod'
import type { CliData, CliFlags, CliHandler } from 'obsidian'
import type BarePlugin from '../../src/main'
import { REGISTERED_CHART_VIEW_TYPES } from '../../src/charts/registered-views'
import type { registerChartCliHandlers as registerChartCliHandlersType } from '../../src/views/cli-handlers'

void mock.module('obsidian', () => ({
  BasesView: class {},
  ExtraButtonComponent: class {},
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

let registerChartCliHandlers: typeof registerChartCliHandlersType
let defaultSettings: BarePlugin['settings']

beforeAll(async () => {
  const [settingsModule, cliModule, i18nModule] = await Promise.all([
    import('../../src/settings'),
    import('../../src/views/cli-handlers'),
    import('../../src/lang/i18n'),
  ])
  await i18nModule.initializeI18n()
  defaultSettings = settingsModule.DEFAULT_SETTINGS
  registerChartCliHandlers = cliModule.registerChartCliHandlers
})

interface RegisteredHandler {
  readonly command: string
  readonly description: string
  readonly flags: CliFlags | null
  readonly handler: CliHandler
}

const RecordSchema = z.record(z.string(), z.unknown())
const ViewSummarySchema = z.object({
  type: z.string(),
  name: z.string(),
  icon: z.string(),
})
const OptionDescriptorSchema = z.object({
  key: z.string(),
  type: z.string(),
  displayName: z.string(),
})
const ListViewsSchema = z.object({
  views: z.array(ViewSummarySchema),
})
const DescribeViewSchema = z.object({
  type: z.string(),
  options: z.array(OptionDescriptorSchema),
})
const ErrorResponseSchema = z.object({
  error: z.string(),
  availableViews: z.array(z.string()),
})
const ValidateErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({ kind: z.string() }),
})

interface StubPluginContext {
  readonly handlers: () => readonly RegisteredHandler[]
  readonly getMutationCount: () => number
  readonly register: () => void
}

function createStubContext(): StubPluginContext {
  let handlers: readonly RegisteredHandler[] = []
  let mutationCount = 0

  const plugin = {
    settings: defaultSettings,
    registerCliHandler(
      command: string,
      description: string,
      flags: CliFlags | null,
      handler: CliHandler,
    ): void {
      handlers = [...handlers, { command, description, flags, handler }]
    },
    saveData(): Promise<void> {
      mutationCount += 1
      return Promise.resolve()
    },
    saveSettings(): Promise<void> {
      mutationCount += 1
      return Promise.resolve()
    },
    applyTheme(): void {
      mutationCount += 1
    },
  }

  return {
    handlers: () => handlers,
    getMutationCount: () => mutationCount,
    register: () => {
      // BarePlugin is an Obsidian class whose runtime methods are supplied by the host;
      // pass the narrow stub via Parameters<> without double-casting in tests.
      const invoke: (p: typeof plugin) => void = p => {
        Reflect.apply(registerChartCliHandlers, undefined, [p])
      }
      invoke(plugin)
    },
  }
}

async function invokeHandler(
  handlers: readonly RegisteredHandler[],
  command: string,
  params: CliData = {},
): Promise<Record<string, unknown>> {
  const entry = handlers.find(item => item.command === command)
  if (!entry) {
    throw new Error(`Handler not registered: ${command}`)
  }
  const output = await entry.handler(params)
  return RecordSchema.parse(JSON.parse(output))
}

describe('registerChartCliHandlers', () => {
  test('registers the three read-only CLI commands', () => {
    const ctx = createStubContext()
    ctx.register()

    expect(
      ctx
        .handlers()
        .map(h => h.command)
        .sort(),
    ).toEqual([
      'bases-chartkit:describe-view',
      'bases-chartkit:list-views',
      'bases-chartkit:validate-option',
    ])
  })

  test('lists all registered chart view types sorted by type without mutating state', async () => {
    const ctx = createStubContext()
    ctx.register()

    const parsed = ListViewsSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:list-views'),
    )
    expect(parsed.views.map(v => v.type)).toEqual([...REGISTERED_CHART_VIEW_TYPES].sort())
    expect(ctx.getMutationCount()).toBe(0)
  })

  test('describes view options including keys, types, dropdown choices, and defaults', async () => {
    const ctx = createStubContext()
    ctx.register()

    const bar = DescribeViewSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:describe-view', {
        view: 'bar-chart',
      }),
    )
    expect(bar.type).toBe('bar-chart')
    expect(bar.options.some(o => o.key === 'theme' && o.type === 'dropdown')).toBe(true)
    expect(bar.options.some(o => o.key === 'echartsOption' && o.type === 'text')).toBe(true)

    const raw = DescribeViewSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:describe-view', {
        view: 'echarts',
      }),
    )
    expect(raw.type).toBe('echarts')
    expect(raw.options.some(o => o.key === 'echartsOption')).toBe(true)
    expect(ctx.getMutationCount()).toBe(0)
  })

  test('returns a clean error and available views for missing or unknown view type', async () => {
    const ctx = createStubContext()
    ctx.register()

    const missing = ErrorResponseSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:describe-view', {}),
    )
    expect(missing.error).toContain('Missing required --view flag')
    expect(missing.availableViews).toEqual([...REGISTERED_CHART_VIEW_TYPES].sort())

    const unknown = ErrorResponseSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:describe-view', {
        view: 'nonexistent-chart',
      }),
    )
    expect(unknown.error).toContain('Unknown view type "nonexistent-chart"')
    expect(unknown.availableViews).toEqual([...REGISTERED_CHART_VIEW_TYPES].sort())
  })

  test('validates echartsOption overrides cleanly without mutating state', async () => {
    const ctx = createStubContext()
    ctx.register()

    const valid = await invokeHandler(ctx.handlers(), 'bases-chartkit:validate-option', {
      option: '{"title":{"text":"Sales"}}',
    })
    expect(valid).toEqual({
      ok: true,
      kind: 'ok',
      option: { title: { text: 'Sales' } },
    })

    const empty = await invokeHandler(ctx.handlers(), 'bases-chartkit:validate-option', {
      option: '   ',
    })
    expect(empty['ok']).toBe(true)
    expect(empty['kind']).toBe('empty')

    const invalidJson = ValidateErrorSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:validate-option', {
        option: '{bad json',
      }),
    )
    expect(invalidJson.error.kind).toBe('invalid_json')

    const arrayValue = await invokeHandler(ctx.handlers(), 'bases-chartkit:validate-option', {
      option: '[1,2,3]',
    })
    expect(arrayValue).toEqual({
      ok: false,
      error: { kind: 'non_object' },
    })

    const missingFlag = ValidateErrorSchema.parse(
      await invokeHandler(ctx.handlers(), 'bases-chartkit:validate-option', {}),
    )
    expect(missingFlag.error.kind).toBe('missing_flag')

    expect(ctx.getMutationCount()).toBe(0)
  })
})
