import type { BasesOptions } from 'obsidian'

export interface SchemaView {
  readonly type: string
  readonly name: string
  readonly options: readonly BasesOptions[]
}

type JsonSchema = Readonly<Record<string, unknown>>

const OPTION_SCHEMAS: Readonly<Record<string, JsonSchema>> = {
  echartsOption: { type: ['string', 'object'] },
}

function describeOption(option: BasesOptions): JsonSchema {
  const placeholder =
    'placeholder' in option && option.placeholder !== undefined ? ` (${option.placeholder})` : ''
  const description = `${option.displayName}${placeholder}`
  switch (option.type) {
    case 'toggle':
      return { type: 'boolean', description }
    case 'dropdown':
      // A theme can also be a custom theme from the plugin settings.
      return option.key === 'theme'
        ? { type: 'string', description }
        : { enum: Object.keys(option.options), description }
    case 'slider':
      return { type: 'number', description }
    case 'property':
      return {
        type: 'string',
        description: `${description}. Use a property ID, such as note.Amount.`,
      }
    default:
      return { ...(OPTION_SCHEMAS[option.key] ?? { type: ['string', 'number'] }), description }
  }
}

interface OptionDefinition {
  readonly name: string
  readonly schema: JsonSchema
}

type OptionDefinitions = ReadonlyMap<string, OptionDefinition>

function getOptionId(option: BasesOptions): string {
  return JSON.stringify([option.key, describeOption(option)])
}

/** Gives one name to each different option, such as `title` or `valueProp-2`. */
function nameDefinitions(views: readonly SchemaView[]): OptionDefinitions {
  const definitions = new Map<string, OptionDefinition>()
  const counts = new Map<string, number>()
  views
    .flatMap(view => view.options)
    .forEach(option => {
      const id = getOptionId(option)
      if (!definitions.has(id)) {
        const count = (counts.get(option.key) ?? 0) + 1
        counts.set(option.key, count)
        const name = count === 1 ? option.key : `${option.key}-${count}`
        definitions.set(id, { name, schema: describeOption(option) })
      }
    })
  return definitions
}

function referToOption(option: BasesOptions, definitions: OptionDefinitions): JsonSchema {
  return { $ref: `#/definitions/${definitions.get(getOptionId(option))?.name ?? option.key}` }
}

/**
 * Makes a JSON Schema for the chart views of a `.base` file. The schema accepts
 * the keys of Obsidian, and the views of other plugins, without a check.
 */
export function buildBaseSchema(views: readonly SchemaView[]): JsonSchema {
  const sorted = views.toSorted((a, b) => a.type.localeCompare(b.type))
  const definitions = nameDefinitions(sorted)
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'Obsidian base with Bases Chart Kit views',
    type: 'object',
    properties: {
      views: {
        type: 'array',
        items: {
          type: 'object',
          required: ['type'],
          properties: {
            type: {
              description: 'View type',
              anyOf: [{ enum: sorted.map(view => view.type) }, { type: 'string' }],
            },
            name: { type: 'string', description: 'View name' },
          },
          allOf: sorted.map(view => ({
            if: { properties: { type: { const: view.type } } },
            then: {
              title: view.name,
              properties: Object.fromEntries(
                view.options.map(option => [option.key, referToOption(option, definitions)]),
              ),
            },
          })),
        },
      },
    },
    definitions: Object.fromEntries(
      Array.from(definitions.values(), ({ name, schema }) => [name, schema]),
    ),
  }
}

export function formatBaseSchema(views: readonly SchemaView[]): string {
  return `${JSON.stringify(buildBaseSchema(views), null, 2)}\n`
}
