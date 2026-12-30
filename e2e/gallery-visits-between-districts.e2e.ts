import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  getChartOption,
  hoverChartDataPointAndGetTooltip,
  openBasesView,
  waitForVaultIndexed,
} from './helpers/evaluate'

const VIEW = {
  path: 'gallery/visits-between-districts/visits-between-districts.base',
  viewName: 'Visits between districts',
}

interface ChordOptionLike {
  readonly series: ReadonlyArray<{
    readonly type: string
    readonly data: ReadonlyArray<{ readonly name: string }>
    readonly links: ReadonlyArray<{
      readonly source: string
      readonly target: string
      readonly value: number
    }>
  }>
}

test.describe('gallery recipe: visits between districts', () => {
  test('shows the visits of each note in both directions', async ({ obsidianPage: { page } }) => {
    await openBasesView(page, VIEW)
    await waitForVaultIndexed(page)

    const series = asOptionLike<ChordOptionLike>(await getChartOption(page))?.series[0]
    const districts = series?.data.map(node => node.name) ?? []
    const links = series?.links ?? []

    expect(series?.type).toBe('chord')
    expect(districts.toSorted()).toEqual(['Harbor', 'Hillside', 'Market', 'Old Town', 'Riverside'])
    expect(links).toHaveLength(20)
    for (const { source, target } of links) {
      expect(links.some(link => link.source === target && link.target === source)).toBe(true)
    }

    const tooltip = await hoverChartDataPointAndGetTooltip(page, {
      seriesIndex: 0,
      dataIndex: districts.indexOf('Market'),
    })
    expect(tooltip).toContain('Market')
  })
})
