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

export interface TrendOptionConfig {
  readonly x: { readonly key: string; readonly title: string }
  readonly y: { readonly key: string; readonly title: string }
  readonly method: 'linear' | 'polynomial' | 'exponential' | 'logarithmic'
  readonly name: string
  readonly color: string
}

// Draws one point for each note, a trend curve, and the formula of the curve at
// the top left.
export function toTrendOption({ x, y, method, name, color }: TrendOptionConfig): string {
  return toYamlOption({
    dataset: [
      { id: 'bases' },
      {
        id: 'trend',
        fromDatasetId: 'bases',
        transform: { type: 'chartkit:regression', config: { x: x.key, y: y.key, method } },
      },
    ],
    legend: { bottom: 4 },
    tooltip: { trigger: 'item' },
    grid: { top: 40, right: 40, bottom: 80, left: 64 },
    xAxis: { type: 'value', name: x.title, nameLocation: 'middle', nameGap: 28, scale: true },
    yAxis: { type: 'value', name: y.title, nameLocation: 'middle', nameGap: 44, scale: true },
    series: [
      {
        type: 'scatter',
        name: 'Notes',
        datasetId: 'bases',
        symbolSize: 9,
        itemStyle: { opacity: 0.65 },
        encode: { x: x.key, y: y.key },
      },
      {
        type: 'line',
        name,
        datasetId: 'trend',
        smooth: true,
        symbolSize: 0.1,
        itemStyle: { color },
        lineStyle: { width: 3 },
        encode: { x: x.key, y: y.key },
        // The formula column is empty for all the points but the last one.
        label: { show: true, formatter: '{@Formula}', color, fontSize: 14 },
        labelLayout: { x: 64, y: 14, align: 'left' },
      },
    ],
  })
}
