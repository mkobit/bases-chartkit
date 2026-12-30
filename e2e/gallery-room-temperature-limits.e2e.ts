import { test, expect } from './fixtures/obsidian'
import { asOptionLike, getChartOption, getSeriesDataCount, openBasesView } from './helpers/evaluate'

interface TemperatureOptionLike {
  readonly series: readonly {
    readonly name?: string
    readonly datasetIndex?: number
    readonly markPoint?: {
      readonly data?: readonly { readonly type?: string; readonly name?: string }[]
    }
    readonly markLine?: {
      readonly data?: readonly {
        readonly yAxis?: number
        readonly name?: string
        readonly label?: { readonly formatter?: string }
      }[]
    }
  }[]
}

test.describe('gallery recipe: room temperature limits', () => {
  test('labels the minimum, maximum, and threshold on Bases temperature data', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, {
      path: 'gallery/room-temperature-limits/room-temperature-limits.base',
      viewName: 'Room temperature limits',
    })

    const option = asOptionLike<TemperatureOptionLike>(await getChartOption(page))
    expect(option?.series).toHaveLength(1)
    const series = option?.series[0]
    expect(series?.name).toBe('Temperature (°C)')
    expect(series?.datasetIndex).toBe(0)
    expect(series?.markPoint?.data?.map(({ type, name }) => [type, name])).toEqual([
      ['min', 'Minimum'],
      ['max', 'Maximum'],
    ])
    expect(series?.markLine?.data?.[0]).toMatchObject({
      yAxis: 21,
      name: 'Comfort threshold',
      label: { formatter: 'Comfort threshold: 21 °C' },
    })
    await expect
      .poll(() => getSeriesDataCount(page, { seriesIndex: 0 }), { timeout: 15_000 })
      .toBe(14)
  })
})
