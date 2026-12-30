import type { EChartsOption } from 'echarts'
import * as R from 'remeda'
import type { StyleResolverTarget } from './obsidian-theme'
import { isRecord } from './transformers/bases-values'

type SeriesEntry = Readonly<Record<string, unknown>>

function toStillSeries(series: SeriesEntry): SeriesEntry {
  return {
    ...series,
    animation: false,
    // A ripple and a force layout move even when `animation` is false.
    ...(series['type'] === 'effectScatter' ? { showEffectOn: 'emphasis' } : {}),
    ...(isRecord(series['force']) ? { force: { ...series['force'], layoutAnimation: false } } : {}),
  }
}

/** Returns the option without entrance animations, ripples, and layout movement. */
export function withoutMotion(option: EChartsOption): EChartsOption {
  const series: unknown = option.series
  const entries: readonly unknown[] = Array.isArray(series) ? series : [series]
  return R.mergeDeep(
    { ...option, animation: false },
    { series: R.pipe(entries, R.filter(isRecord), R.map(toStillSeries)) },
  )
}

interface MotionPreferenceView {
  readonly matchMedia: (query: string) => { readonly matches: boolean }
}

function isMotionPreferenceView(view: unknown): view is MotionPreferenceView {
  return isRecord(view) && typeof view['matchMedia'] === 'function'
}

/** Applies the "reduce motion" setting of the operating system to a chart option. */
export function respectMotionPreference(
  option: EChartsOption,
  target: StyleResolverTarget | Element,
): EChartsOption {
  const view = target.ownerDocument?.defaultView
  return isMotionPreferenceView(view) && view.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? withoutMotion(option)
    : option
}
