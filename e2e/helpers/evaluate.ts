import type { App } from 'obsidian'
import type { Page } from '../fixtures/obsidian'
import { expect } from './poll'

/**
 * A cold Obsidian profile (fresh configDir, no persisted metadata cache --
 * true of every e2e Obsidian launch) can take longer than 30s to finish
 * indexing/caching frontmatter for the whole example vault before Bases
 * queries resolve, now that the vault contains several large-volume
 * chart-type directories (calendar: 365 notes, heatmap: 168, theme-river:
 * 150). Use this for any expect.poll() that depends on Bases query results
 * resolving (series/indicator/visual data), not just canvas presence.
 *
 * 100s rather than a round 60s or 90s: a clean single run of the
 * sankey-chart rendering test still exceeded a 60_000ms budget on its first
 * attempt, and a full back-to-back run of the whole indexing-sensitive suite
 * produced one more marginal case at 90_000ms -- indexing time is
 * load-sensitive, not a fixed cost. 100s leaves headroom under
 * `scripts/run-e2e.ts`'s 180_000ms per-test timeout for the rest of each
 * test's setup/assertions.
 */
export const VAULT_INDEXED_POLL_TIMEOUT_MS = 100_000

// Unified runner: evaluates `fn` inside the Obsidian renderer. When `args` is
// omitted the function receives only `app`. Args must be JSON-serializable
// since they're shipped over CDP.
export async function evaluateObsidian<T>(page: Page, fn: (app: App) => T | Promise<T>): Promise<T>
export async function evaluateObsidian<T, A>(
  page: Page,
  fn: (app: App, args: A) => T | Promise<T>,
  args: A,
): Promise<T>
export async function evaluateObsidian<T, A>(
  page: Page,
  fn: ((app: App) => T | Promise<T>) | ((app: App, args: A) => T | Promise<T>),
  args?: A,
): Promise<T> {
  const fnSrc = fn.toString()
  return page.evaluate(
    ([src, fnArgs]) => {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- `new Function(...)()` is typed `any` by TypeScript with no way to narrow it further; `fn`'s own signature is the source of truth for what was serialized above.
      const fnObj = new Function(`return (${src})`)() as (app: App, a?: unknown) => T | Promise<T>
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- `activeWindow` is Obsidian's global, typed as a bare `Window` with no `.app` -- the extension is a real Obsidian runtime property with no public type declaration to import instead.
      const obsidianApp = (activeWindow as Window & { app: App }).app
      return fnObj(obsidianApp, fnArgs)
    },
    [fnSrc, args] as const,
  )
}

/**
 * Narrows a value read across the CDP `page.evaluate()` JSON boundary (e.g.
 * from `getChartOption`) to a caller-supplied shape. Nothing on this side can
 * verify a live ECharts option's actual runtime structure beyond "is it
 * non-null" -- every `*OptionLike` interface passed as `T` documents the
 * minimal fields its caller reads, all optional and read via `?.`/`??`, so an
 * actual shape mismatch degrades to an empty/undefined read (caught by the
 * caller's own assertions) rather than a crash.
 */
export function asOptionLike<T>(option: unknown): T | null {
  if (option === null || typeof option !== 'object') {
    return null
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- see function doc comment: this is the one place that bridges the CDP boundary's `unknown` into a caller's declared `*OptionLike` shape.
  return option as T
}

/** A data item: only the value, or the value together with its notes. */
export type DataItemLike<T> = T | { readonly value: T; readonly filePaths: readonly string[] }

export function getItemValue<T>(item: DataItemLike<T>): T {
  return typeof item === 'object' && item !== null && 'filePaths' in item ? item.value : item
}

/**
 * Retrieves the ECharts Option object from the active Bases chart view or any loaded chart view.
 * This reads the live options configured on the actual ECharts instance.
 */
export async function getChartOption(page: Page): Promise<unknown> {
  return evaluateObsidian(page, app => {
    interface ChartLike {
      readonly chart: { readonly getOption: () => unknown } | null
    }

    const isChartView = (obj: unknown): obj is ChartLike => {
      if (obj === null || typeof obj !== 'object') {
        return false
      }
      if (!('getChartOption' in obj) || !('chart' in obj)) {
        return false
      }
      return typeof obj.getChartOption === 'function' && obj.chart !== undefined
    }

    const findChartView = (
      obj: unknown,
      depth: number,
      visited: readonly unknown[],
    ): ChartLike | undefined => {
      if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
        return undefined
      }
      if (depth > 8 || visited.includes(obj)) {
        return undefined
      }
      if (isChartView(obj)) {
        return obj
      }
      const nextVisited = [...visited, obj]
      // Object.values(o: {}) resolves to `any[]`, not `unknown[]` -- there's
      // no index-signature overload for a plain, non-indexed object type.
      // Annotating immediately contains that `any` leak instead of letting it
      // propagate through the rest of the traversal.
      const values: readonly unknown[] = Object.values(obj)
      // Short-circuit at the first match (bck-b39): `??` skips the recursive
      // call for every remaining value once one is found, so this stops
      // descending instead of walking the whole ~90k-node live ECharts/zrender
      // object graph. `.map().find()` evaluated every branch fully before
      // selecting one -- ~10s per call while the chart was still animating.
      return values.reduce<ChartLike | undefined>(
        (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
        undefined,
      )
    }

    const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

    const chartView = leaves.reduce<ChartLike | undefined>(
      (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
      undefined,
    )

    return chartView?.chart?.getOption() ?? null
  })
}

/**
 * Retrieves the resolved per-item visual values (e.g. 'symbolSize') for every
 * data point in one series of the active Bases chart view.
 *
 * Unlike getChartOption, this reads ECharts' internal visual-encoding model —
 * the values actually used to draw each point after any visualMap mapping or
 * per-item callback (e.g. symbolSize) has been applied — rather than the
 * static option object a transformer produced.
 */
export async function getSeriesVisualValues(
  page: Page,
  args: { readonly seriesIndex: number; readonly visualKey: string },
): Promise<ReadonlyArray<unknown>> {
  return evaluateObsidian(
    page,
    (app, a) => {
      interface SeriesDataLike {
        readonly count: () => number
        readonly getItemVisual: (idx: number, key: string) => unknown
      }
      interface SeriesModelLike {
        readonly getData: () => SeriesDataLike
      }
      interface EChartsModelLike {
        readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
      }
      interface ChartLike {
        readonly chart: { readonly getModel: () => EChartsModelLike } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        // Object.values(o: {}) resolves to `any[]`, not `unknown[]` -- there's
        // no index-signature overload for a plain, non-indexed object type.
        // Annotating immediately contains that `any` leak instead of letting it
        // propagate through the rest of the traversal.
        const values: readonly unknown[] = Object.values(obj)
        // Short-circuit at the first match (bck-b39): `??` skips the recursive
        // call for every remaining value once one is found, so this stops
        // descending instead of walking the whole ~90k-node live ECharts/zrender
        // object graph. `.map().find()` evaluated every branch fully before
        // selecting one -- ~10s per call while the chart was still animating.
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const seriesData = chartView?.chart?.getModel().getSeriesByIndex(a.seriesIndex)?.getData()
      if (!seriesData) {
        return []
      }
      return Array.from({ length: seriesData.count() }, (_, idx) =>
        seriesData.getItemVisual(idx, a.visualKey),
      )
    },
    args,
  )
}

/**
 * Retrieves the live item count of one series' internal SeriesData model.
 *
 * A dataZoom component with `filterMode: 'filter'` (the default) rebuilds a
 * series' SeriesData with a new, re-numbered index space covering only the
 * in-window rows -- `getItemGraphicEl`/`getSeriesItemScreenPosition` address
 * that filtered index space, not the original row order a static read of
 * `dataset[0].source` would suggest. This count is the reliable way to find
 * a dataIndex that's guaranteed to exist post-filtering (e.g. `count - 1`
 * for the last visible item), confirmed via
 * node_modules/echarts/lib/data/DataStore.js's selectRange, which allocates
 * a fresh 0..count-1 indices array for the selected rows.
 */
export async function getSeriesDataCount(
  page: Page,
  args: { readonly seriesIndex: number },
): Promise<number> {
  return evaluateObsidian(
    page,
    (app, a) => {
      interface SeriesDataLike {
        readonly count: () => number
      }
      interface SeriesModelLike {
        readonly getData: () => SeriesDataLike
      }
      interface EChartsModelLike {
        readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
      }
      interface ChartLike {
        readonly chart: { readonly getModel: () => EChartsModelLike } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        const values: readonly unknown[] = Object.values(obj)
        // Short-circuit at the first match (bck-b39): `??` skips the recursive
        // call for every remaining value once one is found, so this stops
        // descending instead of walking the whole ~90k-node live ECharts/zrender
        // object graph. `.map().find()` evaluated every branch fully before
        // selecting one -- ~10s per call while the chart was still animating.
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const seriesData = chartView?.chart?.getModel().getSeriesByIndex(a.seriesIndex)?.getData()
      return seriesData?.count() ?? 0
    },
    args,
  )
}

// 'animating': the chart still draws at the timeout. 'missing': the requested
// view has no chart.
export type ChartSettleStatus = 'settled' | 'animating' | 'missing'

/**
 * Waits until the requested view is active and its ECharts instance has drawn
 * no frame for `quietMs`. ECharts triggers 'rendered' for each frame, so this
 * includes animation, force layout steps, and a later `setOption`. The
 * 'finished' event is not sufficient: a listener misses it if it fired earlier,
 * and a force layout can trigger it after each layout step.
 *
 * The view check is necessary because a reused tab can show the previous chart
 * for a moment after `setViewState`.
 *
 * An effect scatter ripple never stops. `freezeRippleAfterMs` sets a ripple
 * period so long that each ring stays at a fixed phase, then returns 'settled'.
 */
export async function waitForChartSettled(
  page: Page,
  view: { readonly path: string; readonly viewName: string },
  options: {
    readonly timeoutMs?: number
    readonly quietMs?: number
    readonly freezeRippleAfterMs?: number
  } = {},
): Promise<ChartSettleStatus> {
  return evaluateObsidian(
    page,
    async (app, a) => {
      interface EChartsInstanceLike {
        readonly on: (event: string, handler: () => void) => void
        readonly off: (event: string, handler: () => void) => void
        readonly getOption: () => { readonly series?: ReadonlyArray<{ readonly type?: string }> }
        readonly setOption: (option: object) => void
      }
      interface ChartLike {
        readonly chart: EChartsInstanceLike | null
        readonly config: { readonly name: string }
      }

      const isChartView = (obj: unknown): obj is ChartLike =>
        obj !== null &&
        typeof obj === 'object' &&
        'getChartOption' in obj &&
        typeof obj.getChartOption === 'function' &&
        'chart' in obj &&
        obj.chart !== undefined &&
        'config' in obj &&
        obj.config !== undefined

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        // Object.values(o: {}) resolves to `any[]`, not `unknown[]` -- there's
        // no index-signature overload for a plain, non-indexed object type.
        // Annotating immediately contains that `any` leak instead of letting it
        // propagate through the rest of the traversal.
        const values: readonly unknown[] = Object.values(obj)
        // Short-circuit at the first match (bck-b39): `??` skips the recursive
        // call for every remaining value once one is found, so this stops
        // descending instead of walking the whole ~90k-node live ECharts/zrender
        // object graph. `.map().find()` evaluated every branch fully before
        // selecting one -- ~10s per call while the chart was still animating.
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const findRequestedChart = (): EChartsInstanceLike | null => {
        const leaf = app.workspace.getLeaf(false)
        if (leaf.getViewState().state?.['file'] !== a.path) {
          return null
        }
        const chartView = findChartView(leaf.view, 0, [])
        return chartView?.config.name === a.viewName ? chartView.chart : null
      }

      let chart: EChartsInstanceLike | null = null
      let foundAt = performance.now()
      let lastFrame = performance.now()
      const onRendered = () => {
        lastFrame = performance.now()
      }
      const deadline = performance.now() + a.timeoutMs
      try {
        while (performance.now() < deadline) {
          const current = findRequestedChart()
          if (current !== chart) {
            chart?.off('rendered', onRendered)
            current?.on('rendered', onRendered)
            chart = current
            foundAt = performance.now()
            lastFrame = foundAt
          }
          if (
            chart &&
            a.freezeRippleAfterMs !== null &&
            performance.now() - foundAt >= a.freezeRippleAfterMs
          ) {
            chart.setOption({
              animation: false,
              series: (chart.getOption().series ?? []).map(series =>
                series.type === 'effectScatter'
                  ? { type: series.type, rippleEffect: { period: 1e9 } }
                  : {},
              ),
            })
            // Hidden windows can pause requestAnimationFrame, so wait on time.
            await new Promise(resolve => setTimeout(resolve, a.quietMs))
            return 'settled'
          }
          if (chart && performance.now() - lastFrame >= a.quietMs) {
            return 'settled'
          }
          await new Promise(resolve => setTimeout(resolve, 50))
        }
        return chart ? 'animating' : 'missing'
      } finally {
        chart?.off('rendered', onRendered)
      }
    },
    {
      ...view,
      timeoutMs: options.timeoutMs ?? 20_000,
      quietMs: options.quietMs ?? 300,
      freezeRippleAfterMs: options.freezeRippleAfterMs ?? null,
    },
  )
}

export interface MapSeriesState {
  readonly subType: string | undefined
  readonly mapName: string | undefined
  readonly regionNames: ReadonlyArray<string>
  readonly items: ReadonlyArray<{ readonly name: string; readonly value: number | null }>
}

/**
 * Retrieves the live-rendered state of a map-type series: its registered map
 * name, the resolved geo coordinate system's region names, and each data
 * item's name/value as ECharts' SeriesData model actually holds them.
 *
 * Region names and item values are only known post-registration:
 * `echarts.registerMap` parses the GeoJSON asset asynchronously, and the
 * coordinate system's region list is built from the *actual* features in
 * that file -- not from the transformer's static `data` array. A missing or
 * malformed map asset, or a `regionProp` value that doesn't match any real
 * feature name, is invisible to unit tests (which only assert on the static
 * option object) but shows up here as an absent/incomplete region list.
 */
export async function getMapSeriesState(
  page: Page,
  args: { readonly seriesIndex: number },
): Promise<MapSeriesState | null> {
  return evaluateObsidian(
    page,
    (app, a) => {
      interface GeoRegionLike {
        readonly name: string
      }
      interface SeriesDataLike {
        readonly count: () => number
        readonly getName: (idx: number) => string
        readonly get: (dimension: string, idx: number) => unknown
      }
      interface SeriesModelLike {
        readonly subType?: unknown
        readonly get: (key: string) => unknown
        readonly getData: () => SeriesDataLike
        readonly coordinateSystem?: { readonly regions?: readonly GeoRegionLike[] }
      }
      interface EChartsModelLike {
        readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
      }
      interface ChartLike {
        readonly chart: { readonly getModel: () => EChartsModelLike } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        // Object.values(o: {}) resolves to `any[]`, not `unknown[]` -- there's
        // no index-signature overload for a plain, non-indexed object type.
        // Annotating immediately contains that `any` leak instead of letting it
        // propagate through the rest of the traversal.
        const values: readonly unknown[] = Object.values(obj)
        // Short-circuit at the first match (bck-b39): `??` skips the recursive
        // call for every remaining value once one is found, so this stops
        // descending instead of walking the whole ~90k-node live ECharts/zrender
        // object graph. `.map().find()` evaluated every branch fully before
        // selecting one -- ~10s per call while the chart was still animating.
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const series = chartView?.chart?.getModel().getSeriesByIndex(a.seriesIndex)
      if (!series) {
        return null
      }

      const seriesData = series.getData()
      const items = Array.from({ length: seriesData.count() }, (_, idx) => {
        const rawValue = seriesData.get('value', idx)
        return {
          name: seriesData.getName(idx),
          value: typeof rawValue === 'number' && !Number.isNaN(rawValue) ? rawValue : null,
        }
      })

      const mapNameRaw = series.get('map')
      const subTypeRaw = series.subType

      return {
        subType: typeof subTypeRaw === 'string' ? subTypeRaw : undefined,
        mapName: typeof mapNameRaw === 'string' ? mapNameRaw : undefined,
        regionNames: series.coordinateSystem?.regions?.map(region => region.name) ?? [],
        items,
      }
    },
    args,
  )
}

/**
 * Waits until Obsidian's MetadataCache has finished resolving every markdown
 * file in the vault -- the same underlying signal a cold e2e launch's
 * "Indexing complete." toast reacts to, and (transitively, via Bases' own
 * listeners) the thing that stops `chart.setOption` from being called again.
 * Position-stability alone isn't a sufficient gate for the hover+tooltip
 * step that follows: an indexing-driven re-render can land at any point,
 * including right as indexing finishes, and resets the tooltip DOM
 * independent of whether a data point's screen position has stopped moving.
 *
 * MetadataCache exposes no synchronous "already resolved" flag, so awaiting
 * the `resolved` event alone can hang: it only fires again for *later* file
 * changes, not for the initial load if that already finished before this
 * function's listener attached. Registering the listener and running the
 * `getCache`-based synchronous check in the same tick (no `await` between
 * them) closes that race -- no event can land in the gap.
 */
export async function waitForVaultIndexed(
  page: Page,
  timeoutMs = VAULT_INDEXED_POLL_TIMEOUT_MS,
): Promise<void> {
  return evaluateObsidian(
    page,
    (app, a: { timeoutMs: number }) => {
      const isFullyResolved = () =>
        app.vault.getMarkdownFiles().every(file => app.metadataCache.getCache(file.path) !== null)

      return new Promise<void>(resolve => {
        let settled = false
        const finish = () => {
          if (settled) {
            return
          }
          settled = true
          app.metadataCache.off('resolved', onResolved)
          clearTimeout(timeoutHandle)
          resolve()
        }
        const onResolved = () => {
          if (isFullyResolved()) {
            finish()
          }
        }

        app.metadataCache.on('resolved', onResolved)
        const timeoutHandle = setTimeout(finish, a.timeoutMs)
        if (isFullyResolved()) {
          finish()
        }
      })
    },
    { timeoutMs },
  )
}

export interface ScreenPosition {
  readonly pageX: number
  readonly pageY: number
  // True while an entrance animation runs. A scatter point has its final
  // position from the start but grows from size zero, so a pointer can miss it.
  readonly animating: boolean
}

/**
 * Finds the on-screen center of a rendered data point's shape (bar, point,
 * slice, node, etc.) via ECharts' internal `getItemGraphicEl` -- the same
 * bounding-box primitive ECharts' own TooltipView uses to position a
 * manually-triggered tooltip. Returns null until that series/dataIndex's
 * graphic element has actually rendered, which can lag behind canvas
 * presence -- poll with `expect.poll` (see `hoverChartDataPointAndGetTooltip`)
 * rather than assuming a single call right after the chart mounts succeeds.
 *
 * Verified reliable for discrete-shape series (bar, scatter/effect-scatter,
 * pie-family) where each dataIndex is one drawable shape, and (as of the
 * ignore/invisible filtering below, plus the vault-indexed wait and
 * position-stability poll in `hoverChartDataPointAndGetTooltip`) for
 * zrender-Group-based series where one dataIndex renders as several
 * sub-elements, confirmed via radar.
 */
export async function getSeriesItemScreenPosition(
  page: Page,
  args: { readonly seriesIndex: number; readonly dataIndex: number; readonly vertexIndex?: number },
): Promise<ScreenPosition | null> {
  return evaluateObsidian(
    page,
    (app, a) => {
      interface BoundingRect {
        readonly x: number
        readonly y: number
        readonly width: number
        readonly height: number
      }
      interface GraphicElLike {
        readonly type?: string
        readonly getBoundingRect?: () => BoundingRect
        // zrender's Transformable#updateTransform composes each element's local
        // matrix with its parent's during render, so by the time an element is
        // actually on-screen this 6-value affine matrix ([a,b,c,d,e,f], applied
        // as x'=a*x+c*y+e, y'=b*x+d*y+f) is already the full local-to-global
        // transform -- not just this element's own local one. Required for
        // anything nested inside a rotated/translated group (polar coordinate
        // systems: radar, rose, polar-line/scatter, radial-bar, sunburst), where
        // the raw bounding rect alone (cartesian bars' common case) is off.
        readonly transform?: readonly [number, number, number, number, number, number]
        // Present on zrender Group elements (e.g. radar/parallel: one whole
        // multi-vertex shape per dataIndex, grouping its outline path plus a
        // sub-group of small per-vertex symbol dots).
        readonly childCount?: () => number
        readonly childAt?: (idx: number) => GraphicElLike | undefined
        // zrender's own raycast (Displayable#contain) skips an element (and
        // everything under it) when either is set -- e.g. radar's polygon has
        // `ignore = true` whenever no areaStyle is configured, since an unfilled
        // polygon has nothing to paint. A bounding-rect center inside an
        // ignored/invisible shape will never register a real mouse hit, so it
        // must be excluded rather than left to lose the smallest-area tie-break
        // by coincidence.
        readonly ignore?: boolean
        readonly invisible?: boolean
        readonly parent?: GraphicElLike | null
        readonly animators?: readonly unknown[]
        readonly getClipPath?: () => GraphicElLike | null | undefined
        // zrender Sector shapes (sunburst's per-node piece extends
        // graphic.Sector, confirmed in
        // node_modules/echarts/lib/chart/sunburst/SunburstPiece.js) expose
        // their own local geometry here. A bounding-rect center is wrong for
        // these: a sector's rectangular bbox is the bounding box of the whole
        // annular wedge, and for a wide-angle wedge that center point commonly
        // falls inside a DIFFERENT, smaller-radius ring's sector instead of
        // the wedge it's meant to identify -- confirmed via bck-44x hovering
        // sunburst's widest top-level child consistently landed on its own
        // parent ring. The angle/radius midpoint of the sector itself is
        // always inside the wedge regardless of its angular width.
        readonly shape?:
          | {
              readonly cx: number
              readonly cy: number
              readonly r0: number
              readonly r: number
              readonly startAngle: number
              readonly endAngle: number
            }
          | {
              // zrender Polyline shapes (parallel's per-row line, confirmed in
              // node_modules/echarts/lib/chart/parallel/ParallelView.js's addEl:
              // one flat graphic.Polyline per dataIndex, one point per axis
              // crossing, no per-vertex children). A bounding-rect center is wrong
              // here too, for the same reason as sunburst's Sector: the polyline
              // zigzags across every parallel axis, so its bbox center generally
              // lands in empty space between axes rather than on the line itself.
              // The exact vertex ECharts computed for one axis crossing is already
              // sitting in this array -- no coordinate-system math needed.
              readonly points: ReadonlyArray<readonly [number, number]>
            }
      }

      interface LeafShape extends GraphicElLike {
        readonly getBoundingRect: () => BoundingRect
      }

      function isSector(candidate: GraphicElLike): candidate is GraphicElLike & {
        readonly shape: {
          readonly cx: number
          readonly cy: number
          readonly r0: number
          readonly r: number
          readonly startAngle: number
          readonly endAngle: number
        }
      } {
        return (
          candidate.type === 'sector' && candidate.shape !== undefined && 'cx' in candidate.shape
        )
      }

      function isPolyline(candidate: GraphicElLike): candidate is GraphicElLike & {
        readonly shape: { readonly points: ReadonlyArray<readonly [number, number]> }
      } {
        return (
          candidate.type === 'polyline' &&
          candidate.shape !== undefined &&
          'points' in candidate.shape
        )
      }

      function hasBoundingRect(candidate: GraphicElLike): candidate is LeafShape {
        return typeof candidate.getBoundingRect === 'function'
      }

      function isHitTestable(candidate: GraphicElLike): boolean {
        return candidate.ignore !== true && candidate.invisible !== true
      }

      // getItemGraphicEl can return a zrender Group rather than a single drawable
      // shape (true for radar/parallel, where one dataIndex is a whole
      // multi-point shape, not a discrete per-point mark). A group's own
      // aggregate bounding-rect center is frequently empty space -- e.g. a
      // radar polygon with no areaStyle is hollow, so its visual center hits
      // nothing. Recurse to the actual hit-testable leaf shapes and hover the
      // smallest one: small leaves are the individual point/symbol marks; large
      // ones (the connecting polyline/polygon outline) span the whole shape and
      // are much more likely to have an empty center.
      function collectLeafShapes(candidate: GraphicElLike): readonly LeafShape[] {
        if (!isHitTestable(candidate)) {
          return []
        }
        const count = candidate.childCount ? candidate.childCount() : 0
        if (count === 0) {
          return hasBoundingRect(candidate) ? [candidate] : []
        }
        return Array.from({ length: count }, (_, i) => candidate.childAt?.(i))
          .filter((child): child is GraphicElLike => child !== undefined)
          .flatMap(collectLeafShapes)
      }

      function smallestLeafShape(candidate: GraphicElLike): GraphicElLike {
        const leafShapes = collectLeafShapes(candidate)
        return leafShapes.length === 0
          ? candidate
          : leafShapes.reduce((smallest, next) => {
              const smallestRect = smallest.getBoundingRect()
              const nextRect = next.getBoundingRect()
              return nextRect.width * nextRect.height < smallestRect.width * smallestRect.height
                ? next
                : smallest
            })
      }
      interface SeriesDataLike {
        readonly getItemGraphicEl: (idx: number) => GraphicElLike | undefined
      }
      interface SeriesModelLike {
        readonly getData: () => SeriesDataLike
      }
      interface EChartsModelLike {
        readonly getSeriesByIndex: (index: number) => SeriesModelLike | undefined
      }
      interface ChartLike {
        readonly chart: {
          readonly getModel: () => EChartsModelLike
          readonly getDom: () => HTMLElement
        } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        const values: readonly unknown[] = Object.values(obj)
        // Short-circuit at the first match (bck-b39): `??` skips the recursive
        // call for every remaining value once one is found, so this stops
        // descending instead of walking the whole ~90k-node live ECharts/zrender
        // object graph. `.map().find()` evaluated every branch fully before
        // selecting one -- ~10s per call while the chart was still animating.
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const chart = chartView?.chart
      if (!chart) {
        return null
      }

      const isAnimating = (candidate: GraphicElLike): boolean =>
        (candidate.animators?.length ?? 0) > 0 ||
        (candidate.getClipPath?.()?.animators?.length ?? 0) > 0 ||
        (candidate.parent ? isAnimating(candidate.parent) : false)

      const chartDomRect = chart.getDom().getBoundingClientRect()
      function toScreenPosition(
        localX: number,
        localY: number,
        shape: GraphicElLike,
      ): ScreenPosition {
        const [m0, m1, m2, m3, m4, m5] = shape.transform ?? [1, 0, 0, 1, 0, 0]
        const globalX = m0 * localX + m2 * localY + m4
        const globalY = m1 * localX + m3 * localY + m5
        return {
          pageX: chartDomRect.left + globalX,
          pageY: chartDomRect.top + globalY,
          animating: isAnimating(shape),
        }
      }

      const el = chart
        .getModel()
        .getSeriesByIndex(a.seriesIndex)
        ?.getData()
        .getItemGraphicEl(a.dataIndex)
      if (!el || !hasBoundingRect(el)) {
        return null
      }
      const target = smallestLeafShape(el)
      if (isSector(target)) {
        const { cx, cy, r0, r, startAngle, endAngle } = target.shape
        const midAngle = (startAngle + endAngle) / 2
        const midRadius = (r0 + r) / 2
        return toScreenPosition(
          cx + midRadius * Math.cos(midAngle),
          cy + midRadius * Math.sin(midAngle),
          target,
        )
      }
      if (isPolyline(target)) {
        const point = target.shape.points[a.vertexIndex ?? 0]
        return point ? toScreenPosition(point[0], point[1], target) : null
      }
      if (!hasBoundingRect(target)) {
        return null
      }

      const rect = target.getBoundingRect()
      return toScreenPosition(rect.x + rect.width / 2, rect.y + rect.height / 2, target)
    },
    args,
  )
}

/**
 * Reads ECharts' tooltip DOM node's rendered text content, if currently
 * visible. ECharts appends the tooltip element inside the chart's own root
 * container (`api.getDom()`), not `document.body`, and gives it no default
 * className -- it's identifiable only via a `domBelongToZr` JS property set
 * by TooltipHTMLContent. Returns null while hidden/empty.
 *
 * Concatenates every matching div rather than taking the first: a chart with
 * `axisPointer: { type: 'cross' }` (e.g. candlestick) renders a separate
 * small crosshair-value label alongside the main tooltip box, both marked
 * `domBelongToZr` -- taking only the first one risks reading just the
 * crosshair label instead of (or as well as) the actual tooltip content,
 * confirmed via a live run truncating candlestick's OHLC tooltip down to a
 * single axis value.
 */
export async function getTooltipText(page: Page): Promise<string | null> {
  return evaluateObsidian(page, () => {
    const isZrOwnedDiv = (el: Element): el is Element & { readonly domBelongToZr: boolean } =>
      'domBelongToZr' in el && el.domBelongToZr === true

    const chartRoot = document.querySelector('.bases-echarts')
    if (!chartRoot) {
      return null
    }
    const text = Array.from(chartRoot.querySelectorAll('div'))
      .filter(isZrOwnedDiv)
      .map(el => el.textContent ?? '')
      .join(' ')
    return text.length > 0 ? text : null
  })
}

/**
 * Checks whether an ECharts graph series force simulation is iterating.
 *
 * ECharts graph force layout steps ~510 iterations via `setTimeout(step, 16)` in `GraphView.js`.
 * It sets `_layouting = true` during active simulation and `_layouting = false` when finished (`friction < 0.01`).
 * Returns false when the series is not a force graph or when the simulation stops.
 */
export async function isGraphLayouting(page: Page, seriesIndex = 0): Promise<boolean> {
  return evaluateObsidian(
    page,
    (app, a: { readonly seriesIndex: number }) => {
      interface SeriesModelLike {
        readonly mainType?: string
        readonly subType?: string
      }
      interface GraphViewLike {
        readonly _layouting?: boolean
      }
      interface ChartLike {
        readonly chart: {
          readonly getModel: () => {
            readonly getSeriesByIndex: (idx: number) => SeriesModelLike | undefined
          }
          readonly getViewOfSeriesModel: (seriesModel: SeriesModelLike) => GraphViewLike | undefined
        } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        const values: readonly unknown[] = Object.values(obj)
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const chart = chartView?.chart
      if (!chart) {
        return false
      }
      const seriesModel = chart.getModel().getSeriesByIndex(a.seriesIndex)
      if (!seriesModel || seriesModel.subType !== 'graph') {
        return false
      }
      const view = chart.getViewOfSeriesModel(seriesModel)
      return view?._layouting === true
    },
    { seriesIndex },
  )
}

/**
 * Shows the tooltip of one data item through ECharts' public `showTip` action
 * and returns the tooltip text.
 *
 * Use this instead of `hoverChartDataPointAndGetTooltip` when the position of
 * a data item is random, such as a node in a force layout. A pointer hits the
 * topmost shape at a pixel, and the label of a different node can be on top of
 * the target node. `showTip` addresses the data item directly, so the layout
 * has no effect on the result.
 *
 * The action and the read run in one renderer task, so no re-render or pointer
 * event can occur between them. This does not test pointer hit detection.
 * Only item-triggered tooltips are supported: see
 * `hoverChartDataPointAndGetTooltip` for the limit on axis-triggered tooltips.
 */
export async function showDataItemTooltip(
  page: Page,
  args: { readonly seriesIndex: number; readonly dataIndex: number },
): Promise<string | null> {
  return evaluateObsidian(
    page,
    (app, a) => {
      interface ChartLike {
        readonly chart: {
          readonly dispatchAction: (payload: {
            readonly type: string
            readonly seriesIndex: number
            readonly dataIndex: number
          }) => void
          readonly getDom: () => HTMLElement
        } | null
      }

      const isChartView = (obj: unknown): obj is ChartLike => {
        if (obj === null || typeof obj !== 'object') {
          return false
        }
        if (!('getChartOption' in obj) || !('chart' in obj)) {
          return false
        }
        return typeof obj.getChartOption === 'function' && obj.chart !== undefined
      }

      const findChartView = (
        obj: unknown,
        depth: number,
        visited: readonly unknown[],
      ): ChartLike | undefined => {
        if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) {
          return undefined
        }
        if (depth > 8 || visited.includes(obj)) {
          return undefined
        }
        if (isChartView(obj)) {
          return obj
        }
        const nextVisited = [...visited, obj]
        const values: readonly unknown[] = Object.values(obj)
        return values.reduce<ChartLike | undefined>(
          (found, value) => found ?? findChartView(value, depth + 1, nextVisited),
          undefined,
        )
      }

      const isZrOwnedDiv = (el: Element): boolean =>
        'domBelongToZr' in el && el.domBelongToZr === true

      const leaves = [app.workspace.getLeaf(false), ...app.workspace.getLeavesOfType('bases')]

      const chartView = leaves.reduce<ChartLike | undefined>(
        (found, leaf) => found ?? (leaf ? findChartView(leaf.view, 0, []) : undefined),
        undefined,
      )

      const chart = chartView?.chart
      if (!chart) {
        return null
      }
      chart.dispatchAction({
        type: 'showTip',
        seriesIndex: a.seriesIndex,
        dataIndex: a.dataIndex,
      })
      const text = Array.from(chart.getDom().querySelectorAll('div'))
        .filter(isZrOwnedDiv)
        .map(el => el.textContent ?? '')
        .join(' ')
      return text.length > 0 ? text : null
    },
    args,
  )
}

/**
 * Moves the real (OS-level) mouse over a specific data point's rendered
 * shape and returns the tooltip text that appears.
 *
 * Uses a genuine `page.mouse.move` rather than
 * `chart.dispatchAction({type: 'showTip', seriesIndex, dataIndex})` --
 * confirmed empirically that the dispatchAction path silently no-ops for
 * axis-triggered tooltips (bar/line/area) whenever the chart doesn't
 * explicitly configure an `axisPointer` component, since ECharts'
 * `_manuallyAxisShowTip` requires `ecModel.getComponent('axisPointer')` to
 * already exist. A real mouse hover exercises the exact same hit-testing
 * code path a user's pointer does, regardless of trigger/axisPointer config,
 * so it works uniformly across every chart type.
 *
 * Waits for the target position to stabilize before hovering, not just for
 * the graphic element to exist: `data.setItemGraphicEl` runs -- making
 * `getSeriesItemScreenPosition` resolve -- as soon as ECharts starts
 * rendering a data item, before its entrance animation completes. Bases can
 * also call `chart.setOption` more than once as vault indexing catches up
 * (an early render of incomplete/empty data, then a later one with the real
 * data), and each `setOption` restarts the affected items' entrance
 * animation -- so even waiting for one `chart.on('finished', ...)` event
 * isn't reliable, since it may fire after an earlier, irrelevant render. For
 * a bar chart's grow-upward animation an in-flight sample is harmless -- a
 * point sampled mid-animation still ends up inside the taller final bar. For
 * radar it isn't: every point starts collapsed at the polar center and
 * animates outward, so an early sample lands nowhere near the settled vertex
 * symbol. Sampling the position repeatedly and waiting for it to stop moving
 * is correct regardless of how many render/animation passes happen.
 */
export async function waitForChartDataPoint(
  page: Page,
  args: { readonly seriesIndex: number; readonly dataIndex: number; readonly vertexIndex?: number },
): Promise<ScreenPosition> {
  await waitForVaultIndexed(page)

  await expect
    .poll(() => getSeriesItemScreenPosition(page, args), { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS })
    .not.toBeNull()

  // For charts with force simulation (e.g. graph with layout: 'force'), wait
  // for the physics simulation's step loop to finish completely (~510 steps / ~8s)
  // before measuring screen positions or hovering.
  // Otherwise, intermediate oscillation turnarounds satisfy the position-stability
  // poll below while nodes are still moving, causing the pointer to land on an
  // adjacent moving node (bck-bpe).
  await expect
    .poll(() => isGraphLayouting(page, args.seriesIndex), {
      timeout: VAULT_INDEXED_POLL_TIMEOUT_MS,
    })
    .toBe(false)

  let previous: ScreenPosition | null = null
  await expect
    .poll(
      async () => {
        const current = await getSeriesItemScreenPosition(page, args)
        const stable =
          current !== null &&
          !current.animating &&
          previous !== null &&
          Math.abs(current.pageX - previous.pageX) < 0.5 &&
          Math.abs(current.pageY - previous.pageY) < 0.5
        previous = current
        return stable
        // Same VAULT_INDEXED_POLL_TIMEOUT_MS budget as the existence poll above,
        // not a short fixed window -- confirmed via a live failure screenshot that
        // Obsidian's "Indexing vault..." banner was still active when a 5000ms
        // budget ran out, meaning Bases can still be restarting entrance
        // animations via repeated setOption calls well past 5s in a loaded
        // environment.
      },
      { timeout: VAULT_INDEXED_POLL_TIMEOUT_MS, intervals: [100] },
    )
    .toBe(true)

  const target = await getSeriesItemScreenPosition(page, args)
  if (!target) {
    throw new Error(
      `no rendered graphic element for seriesIndex=${args.seriesIndex} dataIndex=${args.dataIndex} even after polling succeeded`,
    )
  }
  return target
}

export async function hoverChartDataPointAndGetTooltip(
  page: Page,
  args: { readonly seriesIndex: number; readonly dataIndex: number; readonly vertexIndex?: number },
  // `page.mouse.move` sends a single instantaneous mousemove by
  // default (no intermediate events). That's sufficient to trigger every
  // trigger:'item' and cartesian trigger:'axis' tooltip in this codebase,
  // but polar-line's trigger:'axis' + coordinateSystem:'polar' combination
  // (the only one of its kind here) never showed a tooltip at all from a
  // single jump in live runs, and reliably did once the move was broken into
  // multiple intermediate mousemove events -- polar's axis-pointer angle
  // resolution appears to need a real, gradual pointer path rather than a
  // teleport. Defaults to a single move (unchanged behavior for every other
  // caller); pass a higher value only for chart types that need it.
  moveSteps = 1,
): Promise<string> {
  const target = await waitForChartDataPoint(page, args)
  await page.mouse.move(target.pageX, target.pageY, { steps: moveSteps })

  await expect.poll(() => getTooltipText(page), { timeout: 5000 }).not.toBeNull()

  const text = await getTooltipText(page)
  if (text === null) {
    throw new Error('tooltip text was null immediately after a poll confirmed it was non-null')
  }
  return text
}

export interface ScatterDatasetRowLike {
  readonly x: string | number | null
  readonly y: number | null
  readonly s: string
  readonly size?: number
}

export interface ScatterTarget<TRow extends ScatterDatasetRowLike = ScatterDatasetRowLike> {
  readonly seriesIndex: number
  readonly dataIndex: number
  readonly row: TRow
}

/**
 * Picks the dataset row whose normalized `(x, y)` coordinates are farthest from
 * every other row, along with its `(seriesIndex, dataIndex)` in the ECharts
 * filter-transformed series. Avoids hovering a point occluded by a neighbor
 * drawn on top at the same pixel on continuous value axes. Give `toPosition` when
 * the chart does not draw `(x, y)` on straight axes, for example a polar chart.
 */
export function findIsolatedScatterTarget<TRow extends ScatterDatasetRowLike>(
  series: readonly { readonly name?: string }[],
  sourceRows: readonly TRow[],
  toPosition: (row: { readonly x: number; readonly y: number }) => {
    readonly x: number
    readonly y: number
  } = row => row,
): ScatterTarget<TRow> {
  const numericRows = sourceRows.filter(
    (row): row is TRow & { readonly x: number; readonly y: number } =>
      typeof row.x === 'number' && row.y !== null,
  )
  if (numericRows.length === 0) {
    throw new Error('expected at least one numeric scatter row')
  }
  const points = numericRows.map(row => ({ row, position: toPosition(row) }))
  const xs = points.map(({ position }) => position.x)
  const ys = points.map(({ position }) => position.y)
  const xSpan = Math.max(...xs) - Math.min(...xs) || 1
  const ySpan = Math.max(...ys) - Math.min(...ys) || 1

  const candidates = points.map(({ row, position }) => {
    const minSqDist = points.reduce((best, other) => {
      if (other.row === row) {
        return best
      }
      const dx = (position.x - other.position.x) / xSpan
      const dy = (position.y - other.position.y) / ySpan
      return Math.min(best, dx * dx + dy * dy)
    }, Number.POSITIVE_INFINITY)
    return { row, minSqDist }
  })

  const best = candidates.reduce((acc, cur) => (cur.minSqDist > acc.minSqDist ? cur : acc))
  const seriesIndex = series.findIndex(s => s.name === best.row.s)
  if (seriesIndex < 0) {
    throw new Error(`expected a series named ${best.row.s}`)
  }
  const dataIndex = sourceRows.filter(r => r.s === best.row.s).indexOf(best.row)
  return { seriesIndex, dataIndex, row: best.row }
}

/**
 * Opens one view of a `.base` file in a new tab and waits until its first
 * series has data.
 */
export async function openBasesView(
  page: Page,
  view: { readonly path: string; readonly viewName: string },
): Promise<void> {
  await evaluateObsidian(
    page,
    async (app, args) => {
      await new Promise<void>(resolve => {
        app.workspace.onLayoutReady(() => resolve())
      })
      await app.workspace.getLeaf('tab').setViewState({
        type: 'bases',
        state: { file: args.path, viewName: args.viewName },
        active: true,
      })
    },
    view,
  )
  await waitForVaultIndexed(page)
  await expect
    .poll(() => getSeriesDataCount(page, { seriesIndex: 0 }), {
      timeout: VAULT_INDEXED_POLL_TIMEOUT_MS,
    })
    .toBeGreaterThan(0)
}
