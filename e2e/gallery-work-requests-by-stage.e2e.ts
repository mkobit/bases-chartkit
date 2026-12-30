import type { SankeySeriesOption } from 'echarts'
import { expect, test } from './fixtures/obsidian'
import { asOptionLike, evaluateObsidian, getChartOption, openBasesView } from './helpers/evaluate'

interface SankeyOptionLike {
  readonly series?: readonly SankeySeriesOption[]
}

const VIEW = {
  path: 'gallery/work-requests-by-stage/work-requests-by-stage.base',
  viewName: 'Work requests by stage',
}

test.describe('gallery recipe: work requests by stage', () => {
  test('styles each stage and keeps link values aligned with the request notes', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const option = asOptionLike<SankeyOptionLike>(await getChartOption(page))
    const series = option?.series?.[0]
    expect(series?.type).toBe('sankey')
    expect(series?.levels?.map(level => level.depth)).toEqual([0, 1, 2, 3])
    expect(series?.levels?.map(level => level.itemStyle?.color)).toEqual([
      '#0072b2',
      '#ba661b',
      '#008c70',
      '#b95991',
    ])
    expect(series?.levels?.every(level => level.lineStyle?.color === 'source')).toBe(true)
    expect(series?.levels?.every(level => level.lineStyle?.opacity === 0.95)).toBe(true)

    const noteAmounts = await evaluateObsidian(page, app =>
      app.vault
        .getMarkdownFiles()
        .filter(file => file.path.startsWith('gallery/work-requests-by-stage/notes/'))
        .map(file => {
          const amount: unknown = app.metadataCache.getFileCache(file)?.frontmatter?.['Requests']
          return typeof amount === 'number' ? amount : null
        })
        .filter((value): value is number => typeof value === 'number')
        .sort((left, right) => left - right),
    )
    const linkAmounts = (series?.links ?? [])
      .map(link => link.value)
      .filter((value): value is number => typeof value === 'number')
      .sort((left, right) => left - right)
    expect(linkAmounts).toEqual(noteAmounts)
  })
})
