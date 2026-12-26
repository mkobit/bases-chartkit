import * as R from 'remeda'
import { deriveSubSeed } from './seed'
import type { ChartExampleSpec, FrontmatterRow } from './spec'

export const LOAD_TEST_COUNTS = {
  barRows: 250,
  lineRows: 1000,
  scatterRows: 1000,
  graphNodes: 120,
  graphEdges: 600,
} as const

const REGIONS = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'EMEA'] as const
const CONTINENTS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'] as const
const GRAPH_ZONES = ['edge', 'gateway', 'api', 'domain', 'data', 'platform'] as const

const BASE_DATE = Temporal.PlainDate.from('2024-01-01')

function hashMix(seed: number, salt: number, index: number): number {
  const step1 = Math.imul(seed ^ Math.imul(salt, 0x9e_37_79_b1), 0x85_eb_ca_6b)
  const step2 = Math.imul(step1 ^ Math.imul(index + 1, 0xc2_b2_ae_35), 0x27_d4_eb_2f)
  return (step2 ^ (step2 >>> 15)) >>> 0
}

function deterministicUnit(seed: number, salt: number, index: number): number {
  return hashMix(seed, salt, index) / 0x1_00_00_00_00
}

function padFixed(value: number, width: number): string {
  return String(value).padStart(width, '0')
}

function sampleBarLoadRows(seed: number): readonly FrontmatterRow[] {
  const subSeed = deriveSubSeed(seed, 'bar:load')
  return Array.from({ length: LOAD_TEST_COUNTS.barRows }, (_, index) => {
    const unit = deterministicUnit(subSeed, 1, index)
    const region = REGIONS[index % REGIONS.length] ?? 'North America'
    const spend = Math.round((25_000 + unit * 475_000) * 100) / 100
    return {
      Department: `Dept-${padFixed(index, 3)}`,
      Spend: spend,
      Region: region,
    }
  })
}

function sampleLineLoadRows(seed: number): readonly FrontmatterRow[] {
  const subSeed = deriveSubSeed(seed, 'line:load')
  return Array.from({ length: LOAD_TEST_COUNTS.lineRows }, (_, index) => {
    const noise = (deterministicUnit(subSeed, 2, index) - 0.5) * 18_000
    const seasonal = Math.sin((index / 30) * Math.PI * 2) * 12_000
    const trend = index * 35
    const revenue = Math.round((65_000 + trend + seasonal + noise) * 100) / 100
    return {
      Date: BASE_DATE.add({ days: index }),
      Revenue: revenue,
    }
  })
}

function sampleScatterLoadRows(seed: number): readonly FrontmatterRow[] {
  const subSeed = deriveSubSeed(seed, 'scatter:load')
  return Array.from({ length: LOAD_TEST_COUNTS.scatterRows }, (_, index) => {
    const gdpUnit = deterministicUnit(subSeed, 3, index)
    const lifeUnit = deterministicUnit(subSeed, 4, index)
    const continent = CONTINENTS[index % CONTINENTS.length] ?? 'Americas'
    const gdp = Math.round((1_200 + gdpUnit * 98_800) * 10) / 10
    const lifeExpectancy =
      Math.round((52 + Math.log10(1 + gdp / 5_000) * 20 + (lifeUnit - 0.5) * 12) * 10) / 10
    return {
      GDP: gdp,
      LifeExpectancy: lifeExpectancy,
      Continent: continent,
    }
  })
}

function buildGraphEdgeKey(sourceIndex: number, targetIndex: number): string {
  return `${sourceIndex}->${targetIndex}`
}

function pickCrossEdge(
  subSeed: number,
  nodeCount: number,
  attemptOffset: number,
): readonly [number, number] {
  const sourceIndex = hashMix(subSeed, 5, attemptOffset) % nodeCount
  const rawStep = (hashMix(subSeed, 6, attemptOffset) % (nodeCount - 2)) + 2
  const targetIndex = (sourceIndex + rawStep) % nodeCount
  return [sourceIndex, targetIndex]
}

function collectCrossEdgePairs(
  subSeed: number,
  nodeCount: number,
  needed: number,
  existing: ReadonlySet<string>,
): readonly (readonly [number, number])[] {
  const candidates = Array.from({ length: needed * 4 }, (_, attempt) =>
    pickCrossEdge(subSeed, nodeCount, attempt),
  )

  return R.pipe(
    candidates,
    R.reduce(
      (
        acc: {
          readonly seen: ReadonlySet<string>
          readonly pairs: readonly (readonly [number, number])[]
        },
        pair,
      ) => {
        if (acc.pairs.length >= needed) {
          return acc
        }
        const key = buildGraphEdgeKey(pair[0], pair[1])
        if (pair[0] === pair[1] || acc.seen.has(key)) {
          return acc
        }
        return {
          seen: new Set([...acc.seen, key]),
          pairs: [...acc.pairs, pair],
        }
      },
      { seen: existing, pairs: [] },
    ),
    state => state.pairs,
  )
}

function sampleGraphLoadRows(seed: number): readonly FrontmatterRow[] {
  const subSeed = deriveSubSeed(seed, 'graph:load')
  const nodeCount = LOAD_TEST_COUNTS.graphNodes

  // Spanning ring guarantees every node appears and the graph is connected.
  const ringPairs: readonly (readonly [number, number])[] = Array.from(
    { length: nodeCount },
    (_, index) => [index, (index + 1) % nodeCount] as const,
  )
  const ringKeys = new Set(ringPairs.map(([src, dst]) => buildGraphEdgeKey(src, dst)))
  const crossEdgeNeeded = LOAD_TEST_COUNTS.graphEdges - ringPairs.length
  const crossPairs = collectCrossEdgePairs(subSeed, nodeCount, crossEdgeNeeded, ringKeys)
  const allPairs = [...ringPairs, ...crossPairs]

  return allPairs.map(([sourceIndex, targetIndex], edgeIndex) => {
    const trafficUnit = deterministicUnit(subSeed, 7, edgeIndex)
    const zone = GRAPH_ZONES[sourceIndex % GRAPH_ZONES.length] ?? 'api'
    return {
      Source: `Service-${padFixed(sourceIndex, 3)}`,
      Target: `Service-${padFixed(targetIndex, 3)}`,
      Amount: Math.round((1 + trafficUnit * 99) * 10) / 10,
      Zone: zone,
    }
  })
}

const barLoadSpec: ChartExampleSpec = {
  chartType: 'bar',
  description: `Deterministic load-test bar chart with ${LOAD_TEST_COUNTS.barRows} categories.`,
  notePrefix: 'Dept-Load',
  sampleRows: sampleBarLoadRows,
  variants: [
    {
      fileName: 'Load.base',
      viewName: `Department spend (${LOAD_TEST_COUNTS.barRows} rows)`,
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Load.base',
      viewName: `Department spend rotated (${LOAD_TEST_COUNTS.barRows} rows)`,
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, xAxisLabelRotate: 45 },
    },
    {
      fileName: 'Load.base',
      viewName: `Department spend flipped (${LOAD_TEST_COUNTS.barRows} rows)`,
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
  ],
}

const lineLoadSpec: ChartExampleSpec = {
  chartType: 'line',
  description: `Deterministic load-test line chart with ${LOAD_TEST_COUNTS.lineRows} daily points.`,
  notePrefix: 'Revenue-Load',
  sampleRows: sampleLineLoadRows,
  variants: [
    {
      fileName: 'Load.base',
      viewName: `Daily revenue (${LOAD_TEST_COUNTS.lineRows} rows)`,
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, showSymbol: false },
    },
    {
      fileName: 'Load.base',
      viewName: `Daily revenue smoothed (${LOAD_TEST_COUNTS.lineRows} rows)`,
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, smooth: true, showSymbol: false },
    },
  ],
}

const scatterLoadSpec: ChartExampleSpec = {
  chartType: 'scatter',
  description: `Deterministic load-test scatter chart with ${LOAD_TEST_COUNTS.scatterRows} points.`,
  notePrefix: 'Point-Load',
  sampleRows: sampleScatterLoadRows,
  variants: [
    {
      fileName: 'Load.base',
      viewName: `GDP vs life expectancy (${LOAD_TEST_COUNTS.scatterRows} rows)`,
      viewType: 'scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Load.base',
      viewName: `GDP vs life expectancy vintage (${LOAD_TEST_COUNTS.scatterRows} rows)`,
      viewType: 'scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
  ],
}

const graphLoadSpec: ChartExampleSpec = {
  chartType: 'graph',
  description: `Deterministic load-test graph with ${LOAD_TEST_COUNTS.graphNodes} nodes and ${LOAD_TEST_COUNTS.graphEdges} edges.`,
  notePrefix: 'Network-Edge-Load',
  sampleRows: sampleGraphLoadRows,
  variants: [
    {
      fileName: 'Load.base',
      viewName: `Service topology (${LOAD_TEST_COUNTS.graphNodes} nodes, ${LOAD_TEST_COUNTS.graphEdges} edges)`,
      viewType: 'graph-chart',
      propBindings: {
        sourceProp: 'note.Source',
        targetProp: 'note.Target',
        valueProp: 'note.Amount',
        categoryProp: 'note.Zone',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Load.base',
      viewName: `Service topology vintage (${LOAD_TEST_COUNTS.graphNodes} nodes, ${LOAD_TEST_COUNTS.graphEdges} edges)`,
      viewType: 'graph-chart',
      propBindings: {
        sourceProp: 'note.Source',
        targetProp: 'note.Target',
        valueProp: 'note.Amount',
        categoryProp: 'note.Zone',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
  ],
}

export const loadRegistry: readonly ChartExampleSpec[] = [
  barLoadSpec,
  lineLoadSpec,
  scatterLoadSpec,
  graphLoadSpec,
]
