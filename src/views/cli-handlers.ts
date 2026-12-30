import type { BasesOptions, CliData } from 'obsidian'
import type BarePlugin from '../main'
import { parseOptionOverride } from '../charts/option-override'
import { CHART_VIEW_REGISTRATIONS } from './register-views'

interface ViewOptionDescriptor {
  readonly key: string
  readonly type: BasesOptions['type']
  readonly displayName: string
  readonly default?: unknown
  readonly placeholder?: string
  readonly options?: Readonly<Record<string, string>>
  readonly min?: number
  readonly max?: number
  readonly step?: number
}

function describeBaseOption(option: BasesOptions): ViewOptionDescriptor {
  const base: ViewOptionDescriptor = {
    key: option.key,
    type: option.type,
    displayName: option.displayName,
    ...(option.default !== undefined ? { default: option.default } : {}),
    ...('placeholder' in option && option.placeholder !== undefined
      ? { placeholder: option.placeholder }
      : {}),
  }

  if (option.type === 'dropdown') {
    return {
      ...base,
      options: option.options,
    }
  }

  if (option.type === 'slider') {
    return {
      ...base,
      ...(option.min !== undefined ? { min: option.min } : {}),
      ...(option.max !== undefined ? { max: option.max } : {}),
      ...(option.step !== undefined ? { step: option.step } : {}),
    }
  }

  return base
}

function formatJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

function handleListViews(): string {
  const views = [...CHART_VIEW_REGISTRATIONS]
    .sort((a, b) => a.type.localeCompare(b.type))
    .map(registration => ({
      type: registration.type,
      name: registration.getName(),
      icon: registration.icon,
    }))
  return formatJson({ views })
}

function handleDescribeView(plugin: BarePlugin, params: CliData): string {
  const viewType = typeof params['view'] === 'string' ? params['view'].trim() : ''
  const availableViews = [...CHART_VIEW_REGISTRATIONS].map(r => r.type).sort()

  if (!viewType) {
    return formatJson({
      error: 'Missing required --view flag.',
      availableViews,
    })
  }

  const registration = CHART_VIEW_REGISTRATIONS.find(r => r.type === viewType)
  if (!registration) {
    return formatJson({
      error: `Unknown view type "${viewType}".`,
      availableViews,
    })
  }

  const options = registration.options(plugin).map(describeBaseOption)
  return formatJson({
    type: registration.type,
    name: registration.getName(),
    icon: registration.icon,
    options,
  })
}

function handleValidateOption(params: CliData): string {
  const rawOption = params['option']
  if (rawOption === undefined) {
    return formatJson({
      ok: false,
      error: { kind: 'missing_flag', message: 'Missing required --option flag.' },
    })
  }

  const result = parseOptionOverride(rawOption)
  if (result.kind === 'error') {
    return formatJson({
      ok: false,
      error: result.error,
    })
  }

  if (result.kind === 'empty') {
    return formatJson({
      ok: true,
      kind: 'empty',
      message: 'Option override is empty.',
    })
  }

  return formatJson({
    ok: true,
    kind: 'ok',
    option: result.value,
  })
}

/**
 * Registers read-only Obsidian CLI handlers for view discovery and option validation.
 */
export function registerChartCliHandlers(plugin: BarePlugin): void {
  plugin.registerCliHandler(
    'bases-chartkit:list-views',
    'List registered Bases Chart Kit view types.',
    null,
    handleListViews,
  )

  plugin.registerCliHandler(
    'bases-chartkit:describe-view',
    'Describe configuration option keys, types, and defaults for a view type.',
    {
      view: {
        value: '<view-type>',
        description: 'Registered view type identifier (for example, bar-chart).',
        required: true,
      },
    },
    params => handleDescribeView(plugin, params),
  )

  plugin.registerCliHandler(
    'bases-chartkit:validate-option',
    'Validate an echartsOption JSON override without modifying vault or plugin state.',
    {
      option: {
        value: '<json>',
        description: 'JSON object string to validate as an echartsOption override.',
        required: true,
      },
    },
    handleValidateOption,
  )
}
