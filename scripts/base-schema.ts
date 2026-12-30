import { z } from 'zod'
import { CUSTOM_SERIES } from '../src/charts/custom-series/custom-series'
import { TRANSFORM_SETTINGS } from '../src/charts/transforms/transform-settings'
import type { ViewOption } from '../src/views/options/view-option'
import { VIEW_OPTIONS } from '../src/views/options/view-options'

type JsonSchema = Readonly<Record<string, unknown>>

function toJsonSchema(schema: z.ZodType): JsonSchema {
  const { $schema: _dialect, ...jsonSchema } = z.toJSONSchema(schema, {
    io: 'input',
    target: 'draft-7',
    unrepresentable: 'any',
  })
  return jsonSchema
}

const COLUMN = z
  .union([z.string(), z.number()])
  .meta({ description: 'The name or the position of a column in the dataset.' })

/**
 * Describes the names of this plugin, such as `chartkit:regression`, and the
 * settings of each one. An object with another name has no rules.
 */
function describeNames(
  nameKey: string,
  settingsKey: string,
  settings: Readonly<Record<string, z.ZodType>>,
): JsonSchema {
  return {
    anyOf: [
      ...Object.entries(settings).map(([name, schema]) => ({
        type: 'object',
        properties: { [nameKey]: { const: name }, [settingsKey]: toJsonSchema(schema) },
        required: schema.safeParse({}).success ? [nameKey] : [nameKey, settingsKey],
      })),
      {
        type: 'object',
        properties: { [nameKey]: { type: 'string', pattern: '^(?!chartkit:)' } },
      },
    ],
  }
}

function oneOrMore(schema: JsonSchema): JsonSchema {
  return { anyOf: [{ type: 'array', items: schema }, schema] }
}

const ECHARTS_DEFINITIONS: JsonSchema = {
  datasetTransform: describeNames(
    'type',
    'config',
    Object.fromEntries(
      Object.entries(TRANSFORM_SETTINGS).map(([type, makeSchema]) => [type, makeSchema(COLUMN)]),
    ),
  ),
  series: describeNames(
    'renderItem',
    'itemPayload',
    Object.fromEntries(CUSTOM_SERIES.map(({ name, settings }) => [name, settings])),
  ),
}

/** Has rules only for the parts that use a transform or a renderer of this plugin. */
const ECHARTS_OPTION: JsonSchema = {
  anyOf: [
    { type: 'string' },
    {
      type: 'object',
      properties: {
        dataset: oneOrMore({
          type: 'object',
          properties: { transform: oneOrMore({ $ref: '#/definitions/datasetTransform' }) },
        }),
        series: oneOrMore({ $ref: '#/definitions/series' }),
      },
    },
  ],
}

function describeOption(option: ViewOption): JsonSchema {
  const schema = {
    ...toJsonSchema(option.schema),
    ...(option.key === 'echartsOption' ? ECHARTS_OPTION : {}),
  }
  // Zod drops the default value of a schema that converts its input.
  const { default: defaultValue } = option.schema.meta() ?? {}
  return defaultValue === undefined ? schema : { ...schema, default: defaultValue }
}

type OptionDefinitions = ReadonlyMap<ViewOption, string>

/** Gives a name to each option that more than one view uses. */
function nameDefinitions(options: readonly ViewOption[]): OptionDefinitions {
  const shared = [...new Set(options)].filter(
    option => options.indexOf(option) !== options.lastIndexOf(option),
  )
  return new Map(
    shared.map((option, index) => {
      const count = shared.slice(0, index).filter(({ key }) => key === option.key).length
      return [option, count === 0 ? option.key : `${option.key}-${count + 1}`]
    }),
  )
}

function describeView(options: readonly ViewOption[], definitions: OptionDefinitions): JsonSchema {
  const required = options.filter(({ isRequired }) => isRequired).map(({ key }) => key)
  return {
    ...(required.length > 0 ? { required } : {}),
    properties: Object.fromEntries(
      options.map(option => {
        const name = definitions.get(option)
        return [
          option.key,
          name === undefined ? describeOption(option) : { $ref: `#/definitions/${name}` },
        ]
      }),
    ),
  }
}

/**
 * Makes a JSON Schema for the chart views of a `.base` file. The schema accepts
 * the keys of Obsidian, and the views of other plugins, without a check.
 */
export function buildBaseSchema(): JsonSchema {
  const views = Object.entries(VIEW_OPTIONS)
  const definitions = nameDefinitions(views.flatMap(([, options]) => options))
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
              anyOf: [{ enum: Object.keys(VIEW_OPTIONS) }, { type: 'string' }],
            },
            name: { type: 'string', description: 'View name' },
          },
          allOf: views.map(([type, options]) => ({
            if: { properties: { type: { const: type } } },
            then: describeView(options, definitions),
          })),
        },
      },
    },
    definitions: {
      ...Object.fromEntries(
        Array.from(definitions, ([option, name]) => [name, describeOption(option)]),
      ),
      ...ECHARTS_DEFINITIONS,
    },
  }
}

export function formatBaseSchema(): string {
  return `${JSON.stringify(buildBaseSchema(), null, 2)}\n`
}
