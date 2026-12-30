import type { EChartsOption } from 'echarts'
import * as R from 'remeda'
import { isRecord } from './transformers/bases-values'

export type OptionOverrideError =
  { readonly kind: 'invalid_json'; readonly message: string } | { readonly kind: 'non_object' }

export type ParsedOverrideResult =
  | { readonly kind: 'empty' }
  | { readonly kind: 'ok'; readonly value: Readonly<Record<string, unknown>> }
  | { readonly kind: 'error'; readonly error: OptionOverrideError }

function parseJsonString(
  rawOverride: string,
):
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly error: OptionOverrideError } {
  try {
    return { ok: true, value: JSON.parse(rawOverride) }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, error: { kind: 'invalid_json', message } }
  }
}

function toRecordResult(value: unknown): ParsedOverrideResult {
  return isRecord(value) && !Array.isArray(value)
    ? { kind: 'ok', value }
    : { kind: 'error', error: { kind: 'non_object' } }
}

function parseNonEmptyStringOverride(rawOverride: string): ParsedOverrideResult {
  const jsonResult = parseJsonString(rawOverride)
  return jsonResult.ok
    ? toRecordResult(jsonResult.value)
    : { kind: 'error', error: jsonResult.error }
}

function parseStringOverride(rawOverride: string): ParsedOverrideResult {
  return rawOverride.trim() === '' ? { kind: 'empty' } : parseNonEmptyStringOverride(rawOverride)
}

export function parseOptionOverride(rawOverride: unknown): ParsedOverrideResult {
  return rawOverride === undefined || rawOverride === null
    ? { kind: 'empty' }
    : typeof rawOverride === 'string'
      ? parseStringOverride(rawOverride)
      : toRecordResult(rawOverride)
}

type SeriesEntry = Readonly<Record<string, unknown>>

function toSeriesEntries(series: unknown): readonly SeriesEntry[] {
  const entries: readonly unknown[] = Array.isArray(series) ? series : [series]
  return entries.filter(isRecord)
}

function findSeriesPatch(
  patches: readonly SeriesEntry[],
  generated: SeriesEntry,
  index: number,
): SeriesEntry | undefined {
  const byName = patches.find(
    (patch): boolean => patch['name'] !== undefined && patch['name'] === generated['name'],
  )
  const byPosition = patches[index]
  return byName ?? (byPosition?.['name'] === undefined ? byPosition : undefined)
}

/**
 * ECharts needs a `type` on every series, so an override can only replace the
 * generated series if each of its entries has one. Any other override is a
 * patch: it keeps the generated data and changes only the given options. A
 * patch array matches by `name`, or by position for an entry without a name. A
 * single patch object applies to every series.
 */
function mergeSeries(generated: unknown, override: unknown): unknown {
  const patches = toSeriesEntries(override)
  const isReplacement = patches.every((entry): boolean => entry['type'] !== undefined)
  const [sharedPatch] = Array.isArray(override) ? [] : patches

  return isReplacement || generated === undefined
    ? override
    : toSeriesEntries(generated).map((entry, index) =>
        R.mergeDeep(entry, sharedPatch ?? findSeriesPatch(patches, entry, index) ?? {}),
      )
}

function mergeOverride(
  option: EChartsOption,
  override: Readonly<Record<string, unknown>>,
): EChartsOption {
  const merged: EChartsOption = R.mergeDeep(option, override)
  return 'series' in override
    ? Object.assign({}, merged, { series: mergeSeries(option.series, override['series']) })
    : merged
}

/**
 * Deep-merges an optional JSON or object override into a generated EChartsOption.
 * See mergeSeries for the rules for `series`.
 *
 * Returns a structured result containing the resulting option and any parse or type error.
 * If the raw override is absent or empty, `error` is null and `option` is returned unmodified.
 * If the raw override is malformed JSON or not a plain object, `error` describes the failure
 * and `option` is returned unmodified so rendering is not blocked.
 */
export function applyOptionOverride(
  option: EChartsOption | null,
  rawOverride: unknown,
): {
  readonly option: EChartsOption | null
  readonly error: OptionOverrideError | null
} {
  const parsed = parseOptionOverride(rawOverride)
  return parsed.kind === 'error'
    ? { option, error: parsed.error }
    : parsed.kind === 'empty' || !option
      ? { option, error: null }
      : { option: mergeOverride(option, parsed.value), error: null }
}
