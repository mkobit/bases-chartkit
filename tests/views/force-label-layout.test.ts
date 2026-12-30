import { describe, expect, mock, test } from 'bun:test'
import { ForceLabelLayoutController, hasGraphSeries } from '../../src/views/force-label-layout'

const DELAY_MS = 20

// Each label update draws a frame, as ECharts does.
function createChart(disposed = false) {
  const events = new EventTarget()
  const finish = () => {
    events.dispatchEvent(new Event('finished'))
  }
  const updateLabelLayout = mock(() => {
    setTimeout(finish, 0)
  })
  const chart = {
    isDisposed: () => disposed,
    updateLabelLayout,
    on: (event: 'finished', handler: () => void) => {
      events.addEventListener(event, handler)
    },
  }
  return { chart, updateLabelLayout, finish }
}

describe('ForceLabelLayoutController', () => {
  test('updates labels one time after the last layout step, and again after a later move', async () => {
    const { chart, updateLabelLayout, finish } = createChart()
    new ForceLabelLayoutController(chart, DELAY_MS)

    finish()
    finish()
    finish()
    expect(updateLabelLayout).toHaveBeenCalledTimes(0)
    await Bun.sleep(DELAY_MS * 6)
    expect(updateLabelLayout).toHaveBeenCalledTimes(1)

    finish()
    await Bun.sleep(DELAY_MS * 6)
    expect(updateLabelLayout).toHaveBeenCalledTimes(2)
  })

  test('does not update a disposed chart', async () => {
    const { chart, updateLabelLayout, finish } = createChart(true)
    new ForceLabelLayoutController(chart, DELAY_MS)
    finish()
    await Bun.sleep(DELAY_MS * 3)
    expect(updateLabelLayout).toHaveBeenCalledTimes(0)
  })
})

test('hasGraphSeries finds a graph in a single series or a list', () => {
  expect(hasGraphSeries({ series: { type: 'graph' } })).toBe(true)
  expect(hasGraphSeries({ series: [{ type: 'bar' }, { type: 'graph' }] })).toBe(true)
  expect(hasGraphSeries({ series: [{ type: 'bar' }] })).toBe(false)
  expect(hasGraphSeries({})).toBe(false)
})
