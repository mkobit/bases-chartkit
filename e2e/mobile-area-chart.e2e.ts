import { createObsidianPage, expect, getActiveCdpClient, test } from './fixtures/obsidian'
import {
  asOptionLike,
  evaluateObsidian,
  getChartOption,
  getTooltipText,
  waitForChartDataPoint,
} from './helpers/evaluate'

test('shows the area chart and opens its tooltip on a phone tap', async () => {
  const client = await getActiveCdpClient()
  const page = createObsidianPage(client)
  const viewport = { width: 390, height: 844 }

  await client.send('Emulation.setDeviceMetricsOverride', {
    ...viewport,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await client.evaluate("localStorage.setItem('EmulateMobile', '1')")
  await client.send('Page.reload')
  await expect
    .poll(
      () =>
        client
          .evaluate<boolean>(
            'Boolean(window.app?.workspace?.layoutReady && document.body.classList.contains("is-phone"))',
          )
          .catch(() => false),
      { timeout: 30_000 },
    )
    .toBe(true)

  await evaluateObsidian(page, async app => {
    app.workspace.leftSplit?.collapse()
    app.workspace.rightSplit?.collapse()
    const leaf = app.workspace.getLeavesOfType('bases')[0] ?? app.workspace.getLeaf('tab')
    await leaf.setViewState({
      type: 'bases',
      state: { file: 'area/Basic.base', viewName: 'Sales by region (area)' },
      active: true,
    })
  })

  const target = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 0 })
  const layout = await page.evaluate(() => {
    const canvas = document.querySelector('.workspace-leaf-content[data-type="bases"] canvas')
    const rect = canvas?.getBoundingClientRect()
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      chartFits:
        rect !== undefined &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.left >= 0 &&
        rect.right <= window.innerWidth &&
        rect.top >= 0 &&
        rect.bottom <= window.innerHeight,
    }
  })
  expect(layout).toEqual({ ...viewport, chartFits: true })
  const option = asOptionLike<{ readonly dataZoom?: readonly { readonly type: string }[] }>(
    await getChartOption(page),
  )
  expect(option?.dataZoom?.map(zoom => zoom.type)).toContain('slider')
  expect(await getTooltipText(page)).toBeNull()
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: target.pageX, y: target.pageY }],
  })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => getTooltipText(page)).not.toBeNull()
  expect(await getTooltipText(page)).toContain('Date: 2024-01-01')
  await expect(page.locator('.notice', { hasText: 'Indexing complete.' })).not.toBeVisible()
  await Bun.write('.scratch/mobile-area-chart/phone-tooltip.png', await page.screenshot())
})
