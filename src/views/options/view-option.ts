import type { BasesOptions } from 'obsidian'
import { z } from 'zod'

/**
 * One option of a chart view. It is the only source for the control in the
 * settings panel, the value that the chart reads, and the published JSON Schema.
 */
export interface ViewOption<Key extends string = string, Value = unknown> {
  readonly key: Key
  /** The input is the value in the `.base` file, and the output is the value for the chart. */
  readonly schema: z.ZodType<Value>
  readonly isRequired: boolean
  /** Makes the control when the panel opens, because the texts depend on the language. */
  readonly toControl: () => BasesOptions
}

interface OptionText {
  readonly label: () => string
  readonly placeholder?: () => string
  /** The English description in the JSON Schema. */
  readonly description: string
}

interface OptionBase<Key extends string> extends OptionText {
  readonly key: Key
}

export const PROPERTY_ID_PATTERN = String.raw`^(note|file|formula)\..+$`
const SIZE_PATTERN = String.raw`^\s*\d+(\.\d+)?%?\s*$`
const NUMBER_PATTERN = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i

function toTexts({ key, label, placeholder }: OptionBase<string>) {
  return {
    key,
    displayName: label(),
    ...(placeholder ? { placeholder: placeholder() } : {}),
  }
}

export function propertyOption<const Key extends string>(
  config: OptionBase<Key> & { readonly required?: boolean },
): ViewOption<Key, string> {
  return {
    key: config.key,
    // The pattern is only in the JSON Schema, so a view still reads an old file.
    schema: z.string().meta({
      description: config.description,
      pattern: PROPERTY_ID_PATTERN,
      examples: ['note.Amount'],
    }),
    isRequired: config.required ?? false,
    toControl: () => ({ type: 'property', ...toTexts(config) }),
  }
}

export function textOption<const Key extends string>(
  config: OptionBase<Key> & {
    readonly examples?: readonly string[]
    readonly required?: boolean
  },
): ViewOption<Key, string> {
  return {
    key: config.key,
    schema: z.string().meta({
      description: config.description,
      ...(config.examples ? { examples: [...config.examples] } : {}),
    }),
    isRequired: config.required ?? false,
    toControl: () => ({ type: 'text', ...toTexts(config) }),
  }
}

/** Obsidian stores the text of a text field, so a number can also be text in the file. */
export function numberOption<const Key extends string>(
  config: OptionBase<Key> & {
    readonly minimum?: number
    readonly maximum?: number
    readonly default?: number
  },
): ViewOption<Key, number> {
  const { minimum, maximum } = config
  return {
    key: config.key,
    schema: z
      .union([
        z.number().meta({
          ...(minimum === undefined ? {} : { minimum }),
          ...(maximum === undefined ? {} : { maximum }),
        }),
        z.string().regex(NUMBER_PATTERN).transform(Number),
      ])
      .meta({
        description: config.description,
        ...(config.default === undefined ? {} : { default: config.default }),
      }),
    isRequired: false,
    toControl: () => ({ type: 'text', ...toTexts(config) }),
  }
}

/** A size in pixels, or a percentage such as `40%`. */
export function sizeOption<const Key extends string>(
  config: OptionBase<Key> & { readonly default?: number | string },
): ViewOption<Key, number | string> {
  return {
    key: config.key,
    schema: z
      .union([
        z.number().meta({ minimum: 0 }),
        // Only the JSON Schema has the pattern, because ECharts reads other texts.
        z
          .string()
          .refine(text => text.trim() !== '')
          .meta({ pattern: SIZE_PATTERN }),
      ])
      .meta({
        description: config.description,
        examples: [20, '40%'],
        ...(config.default === undefined ? {} : { default: config.default }),
      }),
    isRequired: false,
    toControl: () => ({ type: 'text', ...toTexts(config) }),
  }
}

export function toggleOption<const Key extends string>(
  config: OptionBase<Key> & { readonly default?: boolean },
): ViewOption<Key, boolean> {
  return {
    key: config.key,
    schema: z.boolean().meta({
      description: config.description,
      ...(config.default === undefined ? {} : { default: config.default }),
    }),
    isRequired: false,
    toControl: () => ({
      type: 'toggle',
      ...toTexts(config),
      ...(config.default === undefined ? {} : { default: config.default }),
    }),
  }
}

export function choiceOption<const Key extends string, const Choice extends string>(
  config: OptionBase<Key> & {
    readonly choices: Readonly<Record<Choice, () => string>>
    readonly default?: NoInfer<Choice>
  },
): ViewOption<Key, Choice> {
  const values = Object.keys(config.choices)
  const isChoice = (value: unknown): value is Choice =>
    typeof value === 'string' && values.includes(value)
  return {
    key: config.key,
    schema: z.custom<Choice>(isChoice).meta({
      description: config.description,
      ...(config.default === undefined ? {} : { default: config.default }),
      enum: values,
    }),
    isRequired: false,
    toControl: () => ({
      type: 'dropdown',
      ...toTexts(config),
      ...(config.default === undefined ? {} : { default: config.default }),
      options: Object.fromEntries(
        Object.entries<() => string>(config.choices).map(([value, label]) => [value, label()]),
      ),
    }),
  }
}

/** A dropdown for known values that also accepts other text in the file. */
export function openChoiceOption<const Key extends string>(
  config: OptionBase<Key> & {
    readonly choices: Readonly<Record<string, () => string>>
    /** The format of the other text. */
    readonly otherText?: string
    readonly default?: string
  },
): ViewOption<Key, string> {
  const { toControl } = choiceOption(config)
  return {
    key: config.key,
    schema: z.string().meta({
      description: config.description,
      ...(config.default === undefined ? {} : { default: config.default }),
      anyOf: [
        { enum: Object.keys(config.choices) },
        config.otherText === undefined ? { type: 'string' } : { pattern: config.otherText },
      ],
    }),
    isRequired: false,
    toControl,
  }
}

interface OptionReader {
  readonly get: (key: string) => unknown
}

export interface IncorrectValue {
  readonly option: ViewOption
  readonly value: unknown
}

/** Finds the values that the chart cannot read. An empty value is the same as no value. */
export function findIncorrectValues(
  config: OptionReader,
  options: readonly ViewOption[],
): readonly IncorrectValue[] {
  return options
    .map(option => ({ option, value: config.get(option.key) }))
    .filter(({ value }) => value !== undefined && value !== null && value !== '')
    .filter(({ option, value }) => !option.schema.safeParse(value).success)
}

/** Reads an option from the view. A value that does not agree with the schema gives `undefined`. */
export function readOption<Value>(
  config: OptionReader,
  option: ViewOption<string, Value>,
): Value | undefined {
  const result = option.schema.safeParse(config.get(option.key))
  return result.success ? result.data : undefined
}
