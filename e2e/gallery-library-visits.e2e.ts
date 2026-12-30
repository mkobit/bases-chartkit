import { test, expect } from './fixtures/obsidian'
import {
  getMapSeriesState,
  hoverChartDataPointAndGetTooltip,
  openBasesView,
} from './helpers/evaluate'

const VIEW = {
  path: 'gallery/library-visits/library-visits.base',
  viewName: 'Library visits by district',
}

test.describe('gallery recipe: library visits', () => {
  test('joins notes to districts, and keeps a district without a note on the map', async ({
    obsidianPage: { page },
  }) => {
    await openBasesView(page, VIEW)

    const state = await getMapSeriesState(page, { seriesIndex: 0 })
    if (!state) {
      throw new Error('expected a map series in the live chart')
    }
    expect(state.mapName).toBe('gallery/library-visits/assets/districts.geo.json')
    expect(state.regionNames.length).toBe(20)

    const valueOf = (name: string): number | null | undefined =>
      state.items.find(item => item.name === name)?.value
    const regionsWithoutVisits = state.regionNames.filter(name => typeof valueOf(name) !== 'number')
    expect(regionsWithoutVisits).toEqual(['Quarry Ridge'])

    // The note for the mobile library has visits but no district on the map.
    expect(state.regionNames).not.toContain('Mobile library')
    expect(valueOf('Mobile library')).toBeGreaterThan(0)

    const dataIndex = state.items.findIndex(item => item.name === 'Civic Center')
    const tooltip = await hoverChartDataPointAndGetTooltip(page, { seriesIndex: 0, dataIndex })
    expect(tooltip).toMatch(/Civic Center : \d/)
  })
})
