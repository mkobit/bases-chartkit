import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  getChartOption,
  evaluateObsidian,
  openBasesView,
  waitForChartDataPoint,
} from './helpers/evaluate'

const VIEW = {
  path: 'gallery/project-topic-links/project-topic-links.base',
  viewName: 'Project and topic links',
}

test.describe('gallery recipe: project and topic links', () => {
  test('hides overlapping labels and opens a visible project note', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)
    const option = asOptionLike<{
      readonly series: readonly { readonly data: readonly { readonly name: string }[] }[]
    }>(await getChartOption(page))
    const names = option?.series[0]?.data.map(node => node.name) ?? []
    const dataIndex = names.indexOf('Kestrel alerts')
    expect(dataIndex).toBeGreaterThan(0)
    const firstNode = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex })

    const textBounds = await evaluateObsidian(page, app => {
      interface ChartLike {
        readonly chart: {
          readonly getZr: () => {
            readonly storage: {
              readonly getDisplayList: () => readonly {
                readonly type?: string
                readonly ignore?: boolean
                readonly style?: { readonly text?: unknown }
                readonly getBoundingRect?: () => {
                  readonly x: number
                  readonly y: number
                  readonly width: number
                  readonly height: number
                }
                readonly transformCoordToGlobal?: (
                  x: number,
                  y: number,
                ) => readonly [number, number]
              }[]
            }
          }
        } | null
      }
      const isChartLike = (value: unknown): value is ChartLike =>
        value !== null &&
        typeof value === 'object' &&
        'getChartOption' in value &&
        typeof value.getChartOption === 'function' &&
        'chart' in value &&
        value.chart !== null &&
        typeof value.chart === 'object' &&
        'getZr' in value.chart &&
        typeof value.chart.getZr === 'function'
      const findChart = (
        value: unknown,
        depth: number,
        seen: readonly unknown[],
      ): ChartLike | undefined => {
        if (value === null || typeof value !== 'object' || depth > 8 || seen.includes(value)) {
          return undefined
        }
        if (isChartLike(value)) {
          return value
        }
        const nextSeen = [...seen, value]
        return Object.values(value).reduce<ChartLike | undefined>(
          (found, child) => found ?? findChart(child, depth + 1, nextSeen),
          undefined,
        )
      }
      const chart = findChart(app.workspace.getLeaf(false).view, 0, [])?.chart
      if (!chart) {
        return []
      }
      return chart
        .getZr()
        .storage.getDisplayList()
        .filter(
          element =>
            element.type === 'tspan' &&
            element.ignore !== true &&
            typeof element.style?.text === 'string' &&
            element.getBoundingRect !== undefined &&
            element.transformCoordToGlobal !== undefined,
        )
        .map(element => {
          const rect = element.getBoundingRect?.()
          const transform = element.transformCoordToGlobal?.bind(element)
          if (!rect || !transform) {
            return null
          }
          const [left, top] = transform(rect.x, rect.y)
          const [right, bottom] = transform(rect.x + rect.width, rect.y + rect.height)
          return { text: element.style?.text, left, top, right, bottom }
        })
        .filter((rect): rect is NonNullable<typeof rect> => rect !== null)
    })

    const labelBounds = textBounds.filter(
      ({ text }) => typeof text === 'string' && names.includes(text),
    )
    expect(labelBounds.map(label => label.text)).toContain('Kestrel alerts')
    expect(labelBounds.length).toBeGreaterThan(2)
    for (const [index, first] of labelBounds.entries()) {
      for (const second of labelBounds.slice(index + 1)) {
        const overlaps =
          first.left < second.right &&
          first.right > second.left &&
          first.top < second.bottom &&
          first.bottom > second.top
        expect(overlaps).toBe(false)
      }
    }

    await evaluateObsidian(
      page,
      (_app, point) => {
        const canvas = document.elementFromPoint(point.pageX, point.pageY)
        for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
          canvas?.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              clientX: point.pageX,
              clientY: point.pageY,
              ctrlKey: true,
            }),
          )
        }
      },
      firstNode,
    )
    await expect
      .poll(() => evaluateObsidian(page, app => app.workspace.getActiveFile()?.path ?? null))
      .toBe('gallery/project-topic-links/notes/Link-20.md')
  })
})
