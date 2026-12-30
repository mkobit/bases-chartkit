import { test, expect } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getTooltipText,
  openBasesView,
  waitForChartDataPoint,
} from './helpers/evaluate'

type Page = Parameters<typeof getTooltipText>[0]

interface ZoomRange {
  readonly start: number
  readonly end: number
}

interface CanvasSize {
  readonly bottom: number
  readonly width: number
}

const VIEW = {
  path: 'gallery/daily-reading/daily-reading.base',
  viewName: 'Daily reading time',
}

async function drag(
  page: Page,
  from: { readonly x: number; readonly y: number },
  toX: number,
): Promise<void> {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(toX, from.y, { steps: 10 })
  await page.mouse.up()
}

const readZoom = async (page: Page): Promise<ZoomRange> => {
  const option = asOptionLike<{ readonly dataZoom: readonly ZoomRange[] }>(
    await getChartOption(page),
  )
  const zoom = option?.dataZoom[0]
  if (!zoom) {
    throw new Error('expected a dataZoom range')
  }
  return { start: zoom.start, end: zoom.end }
}

const readCanvas = (page: Page): Promise<CanvasSize> =>
  evaluateObsidian(page, () => {
    const rect = document.querySelector('.bases-echarts canvas')?.getBoundingClientRect()
    return { bottom: rect?.bottom ?? 0, width: rect?.width ?? 0 }
  })

test.describe('gallery recipe: daily reading', () => {
  test('dragging the axis handle shows the reading at the new date', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)
    expect(await getTooltipText(page)).toBeNull()

    // The handle starts at 2025-03-20 (index 19), 40 px below the axis line.
    // Two points with known values give the pixel position of zero minutes.
    const rows = await evaluateObsidian(page, app =>
      app.vault
        .getMarkdownFiles()
        .filter(file => file.path.startsWith('gallery/daily-reading/notes/'))
        .toSorted((a, b) => a.path.localeCompare(b.path))
        .map(file => {
          const frontmatter = app.metadataCache.getFileCache(file)?.frontmatter
          return { date: String(frontmatter?.['Date']), minutes: Number(frontmatter?.['Minutes']) }
        }),
    )
    const start = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 19 })
    const targetIndex = 30
    const target = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: targetIndex })
    const startRow = rows[19]
    const targetRow = rows[targetIndex]
    if (!startRow || !targetRow || startRow.minutes === targetRow.minutes) {
      throw new Error('expected two generated notes with different minutes')
    }
    expect(startRow.date).toContain('2025-03-20')
    const pixelsPerMinute = (start.pageY - target.pageY) / (targetRow.minutes - startRow.minutes)
    const axisY = start.pageY + startRow.minutes * pixelsPerMinute

    await drag(page, { x: start.pageX, y: axisY + 40 }, target.pageX)

    await expect.poll(() => getTooltipText(page), { timeout: 5_000 }).toContain(targetRow.date)
    expect(await getTooltipText(page)).toContain(`Minutes: ${targetRow.minutes}`)
  })

  test('a resize keeps the zoom range that the user selected', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)
    const first = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 0 })
    const middle = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 20 })
    const before = await readCanvas(page)

    // Drag the left handle of the slider, which is 20 px high and 10 px above
    // the bottom of the canvas. The handle is about 4 px right of the first point.
    await drag(page, { x: first.pageX + 4, y: before.bottom - 20 }, middle.pageX)
    // The slider updates with a delay. Point 20 of 0 to 44 is at 45%, so a start
    // above 44% means that the last drag step is complete.
    await expect
      .poll(async () => (await readZoom(page)).start, { timeout: 5_000 })
      .toBeGreaterThan(44)
    const selected = await readZoom(page)

    await evaluateObsidian(page, () => {
      const container = document.querySelector<HTMLElement>('.bases-echarts-container')
      if (container) {
        container.style.setProperty('width', `${container.clientWidth - 120}px`)
      }
    })
    await expect
      .poll(async () => (await readCanvas(page)).width, { timeout: 5_000 })
      .toBeLessThan(before.width - 60)

    const resized = await readZoom(page)
    expect(resized.start).toBeCloseTo(selected.start, 1)
    expect(resized.end).toBeCloseTo(selected.end, 1)
  })
})
