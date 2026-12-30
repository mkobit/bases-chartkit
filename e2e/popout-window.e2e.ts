import { expect, test } from './fixtures/obsidian'
import { evaluateObsidian, waitForChartDataPoint } from './helpers/evaluate'

test('opens the note menu of a chart in a popout window', async ({ obsidianPage: { page } }) => {
  await evaluateObsidian(page, async app => {
    const leaf = app.workspace.openPopoutLeaf()
    await leaf.setViewState({
      type: 'bases',
      state: { file: 'scatter/Basic.base' },
      active: true,
    })
  })
  const point = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 0 })

  const menuItems = await evaluateObsidian(
    page,
    (app, { pageX, pageY }) => {
      const canvas = app.workspace
        .getLeavesOfType('bases')[0]
        ?.view.containerEl.querySelector('canvas')
      const view = canvas?.doc.defaultView
      if (!canvas || !view || view === window) {
        throw new Error('The chart is not in a popout window')
      }
      for (const type of ['mousemove', 'contextmenu']) {
        // The event must come from the popout window, as a real click does.
        canvas.dispatchEvent(
          new view.MouseEvent(type, {
            view,
            bubbles: true,
            button: 2,
            clientX: pageX,
            clientY: pageY,
          }),
        )
      }
      return canvas.doc.querySelectorAll('.menu .menu-item').length
    },
    point,
  )
  expect(menuItems).toBeGreaterThan(0)
})
