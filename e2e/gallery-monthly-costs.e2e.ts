import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  hoverChartDataPointAndGetTooltip,
  openBasesView,
  waitForChartDataPoint,
} from './helpers/evaluate'

interface ComboOptionLike {
  readonly series: readonly {
    readonly name?: string
    readonly type?: string
    readonly yAxisIndex?: number
  }[]
  readonly yAxis: readonly { readonly name?: string; readonly alignTicks?: boolean }[]
}

const VIEW = {
  path: 'gallery/monthly-costs/monthly-costs.base',
  viewName: 'Monthly costs and budget variance',
}

test.describe('gallery recipe: monthly costs', () => {
  test('shows stacked costs and the variance line on two aligned axes', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<ComboOptionLike>(await getChartOption(page))
    expect(option?.series.map(({ name, type, yAxisIndex }) => [name, type, yAxisIndex])).toEqual([
      ['Housing', 'bar', 0],
      ['Food', 'bar', 0],
      ['Transport', 'bar', 0],
      ['Budget variance ($)', 'line', 1],
    ])
    expect(option?.yAxis.map(({ name, alignTicks }) => [name, alignTicks])).toEqual([
      ['Cost ($)', true],
      ['Budget variance ($)', true],
    ])

    const tooltip = await hoverChartDataPointAndGetTooltip(page, { seriesIndex: 0, dataIndex: 0 })
    for (const text of ['2025-01', 'Housing', 'Food', 'Transport', 'Budget variance ($)']) {
      expect(tooltip).toContain(text)
    }
  })

  test('Mod+click on a bar segment opens the note for that month and category', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)
    // Food in January is the second generated note.
    const target = await waitForChartDataPoint(page, { seriesIndex: 1, dataIndex: 0 })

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
      target,
    )

    await expect
      .poll(() => evaluateObsidian(page, app => app.workspace.getActiveFile()?.path ?? null), {
        timeout: 15_000,
      })
      .toBe('gallery/monthly-costs/notes/Cost-01.md')
  })
})
