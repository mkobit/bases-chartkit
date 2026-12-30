import { stringify } from 'yaml'

type OptionObject = Readonly<Record<string, unknown>>

// Writes a chart option as the YAML text that the `echartsOption` of a custom
// view holds. Use it when many series differ only in a name, so that the recipe
// can derive them. `lineWidth: 0` keeps each value on one line.
export function toYamlOption(option: OptionObject): string {
  return stringify(option, { lineWidth: 0, aliasDuplicateObjects: false }).trimEnd()
}

export function toDatasetId(value: string | number): string {
  return String(value)
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
}

// `bases` holds the injected query rows. Each filter needs its own dataset,
// because Chart Kit rejects a transform on the `bases` entry.
export function filterDatasets(
  dimension: string,
  values: readonly (string | number)[],
): readonly OptionObject[] {
  return [
    { id: 'bases' },
    ...values.map(value => ({
      id: toDatasetId(value),
      fromDatasetId: 'bases',
      transform: { type: 'filter', config: { dimension, '=': value } },
    })),
  ]
}
