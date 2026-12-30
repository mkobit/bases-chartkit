import { describe, expect, test } from 'bun:test'
import * as R from 'remeda'
import { registry } from '../../scripts/vault-gen/registry'

const SEEDS = [1, 42, 20_260_801]

function rowsFor(chartType: string, seed: number) {
  const spec = registry.find(candidate => candidate.chartType === chartType)
  if (!spec) {
    throw new Error(`no example for ${chartType}`)
  }
  return spec.sampleRows(seed)
}

describe('example vault data', () => {
  test('each view of a base file has a different name', () => {
    const duplicates = registry.flatMap(spec =>
      R.pipe(
        spec.variants,
        R.countBy(variant => `${spec.chartType}/${variant.fileName}: ${variant.viewName}`),
        R.entries(),
        R.filter(([, count]) => count > 1),
        R.map(([name]) => name),
      ),
    )

    expect(duplicates).toEqual([])
  })

  test('the visits into and out of each website page are equal', () => {
    const links = rowsFor('sankey', 42)
    const total = (key: 'Source' | 'Target', page: unknown) =>
      R.sumBy(
        links.filter(link => link[key] === page),
        link => Number(link['Amount']),
      )
    const sources = R.unique(links.map(link => link['Source']))
    const middlePages = sources.filter(page => links.some(link => link['Target'] === page))

    expect(middlePages).toContain('Homepage')
    for (const page of middlePages) {
      expect({ page, visits: total('Target', page) }).toEqual({
        page,
        visits: total('Source', page),
      })
    }
  })

  test.each(['scatter', 'effect-scatter', 'polar-scatter'])(
    '%s countries have a believable life expectancy and one GDP value each',
    chartType => {
      for (const seed of SEEDS) {
        const countries = rowsFor(chartType, seed)
        const lifeExpectancies = countries.map(country => Number(country['LifeExpectancy']))
        const gdpValues = countries.map(country => country['GDP'])

        expect(Math.min(...lifeExpectancies)).toBeGreaterThanOrEqual(48)
        expect(Math.max(...lifeExpectancies)).toBeLessThanOrEqual(92)
        expect(R.unique(gdpValues)).toHaveLength(gdpValues.length)
      }
    },
  )

  test('request latencies are positive and have a long tail of slow requests', () => {
    for (const seed of SEEDS) {
      const latencies = R.sortBy(
        rowsFor('histogram', seed).map(request => Number(request['LatencyMs'])),
        R.identity(),
      )
      const median = latencies[Math.floor(latencies.length / 2)] ?? 0

      expect(latencies[0]).toBeGreaterThan(0)
      expect(R.last(latencies)).toBeGreaterThan(2 * median)
    }
  })
})
