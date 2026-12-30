import { describe, expect, it } from 'bun:test'
import { extractTargetFilePaths } from '../../../src/charts/interactivity'
import { transformDataToChartOption } from '../../../src/charts/transformer'

const row = (source: string | null, target: string, path: string) => ({
  source,
  target,
  file: { path },
})

// The first row has no source, so chart indices do not match row indices.
const ROWS = [
  row(null, 'Skipped', 'skipped.md'),
  row('A', 'B', 'a-to-b.md'),
  row('A', 'C', 'a-to-c.md'),
  row('B', 'C', 'b-to-c.md'),
  row('constructor', 'C', 'constructor-to-c.md'),
]

function openedPaths(
  chartType: 'graph' | 'sankey' | 'chord',
  key: 'data' | 'links',
  matches: (item: object) => boolean,
): readonly string[] {
  const option = transformDataToChartOption(ROWS, 'source', 'target', chartType)
  const series = Array.isArray(option.series) ? option.series[0] : option.series
  const items: unknown = series && key in series ? Reflect.get(series, key) : undefined
  const list: readonly unknown[] = Array.isArray(items) ? items : []
  const dataIndex = list.findIndex(
    item => typeof item === 'object' && item !== null && matches(item),
  )
  expect(dataIndex).toBeGreaterThanOrEqual(0)
  return extractTargetFilePaths({ dataIndex, data: list[dataIndex] }, ROWS)
}

const isNode = (name: string) => (item: object) => 'name' in item && item.name === name
const isLink = (source: string, target: string) => (item: object) =>
  'source' in item && item.source === source && 'target' in item && item.target === target

describe.each(['graph', 'sankey', 'chord'] as const)('%s note navigation', chartType => {
  it('finds each note that has the node as its source', () => {
    expect(openedPaths(chartType, 'data', isNode('A'))).toEqual(['a-to-b.md', 'a-to-c.md'])
  })

  it('ignores notes that only point to a node with its own notes', () => {
    expect(openedPaths(chartType, 'data', isNode('B'))).toEqual(['b-to-c.md'])
  })

  it('finds the notes that point to a node that is never a source', () => {
    expect(openedPaths(chartType, 'data', isNode('C'))).toEqual([
      'a-to-c.md',
      'b-to-c.md',
      'constructor-to-c.md',
    ])
  })

  it('finds the note for a node with the name of an object property', () => {
    expect(openedPaths(chartType, 'data', isNode('constructor'))).toEqual(['constructor-to-c.md'])
  })

  it('finds the note of a link after a skipped row', () => {
    expect(openedPaths(chartType, 'links', isLink('B', 'C'))).toEqual(['b-to-c.md'])
  })
})
