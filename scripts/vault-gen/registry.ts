import * as fc from 'fast-check'
import * as R from 'remeda'
import { barChartArbitrary, stackedBarChartArbitrary } from '../generators/bar'
import { bulletChartArbitrary } from '../generators/bullet'
import {
  boxplotChartArbitrary,
  histogramChartArbitrary,
  paretoChartArbitrary,
  waterfallChartArbitrary,
} from '../generators/distribution'
import { candlestickChartArbitrary } from '../generators/financial'
import {
  chordChartArbitrary,
  linesChartArbitrary,
  sankeyChartArbitrary,
  type ChordSample,
} from '../generators/flow'
import { graphChartArbitrary, type GraphSample } from '../generators/graph'
import { funnelChartArbitrary } from '../generators/funnel'
import { gaugeChartArbitrary, type GaugeSample } from '../generators/gauge'
import { ganttChartArbitrary } from '../generators/gantt'
import { calendarChartArbitrary, heatmapChartArbitrary } from '../generators/heatmap'
import {
  sunburstChartArbitrary,
  treeChartArbitrary,
  treemapChartArbitrary,
} from '../generators/hierarchy'
import { lineChartArbitrary, stackedAreaChartArbitrary } from '../generators/line'
import { pieChartArbitrary } from '../generators/pie'
import { roseChartArbitrary } from '../generators/rose'
import type { RoseSample } from '../generators/rose'
import { polarLineChartArbitrary } from '../generators/polar'
import { radarChartArbitrary } from '../generators/radar'
import { bubbleChartArbitrary } from '../generators/bubble'
import { demographicScatterArbitrary } from '../generators/scatter'
import { mapChartArbitrary, type MapSample } from '../generators/map'
import { themeRiverChartArbitrary } from '../generators/theme-river'
import { galleryRecipes } from './gallery/recipes'
import { defineChartExampleSpec, echartsExample } from './spec'
import type { ChartExampleSpec } from './spec'

interface BarSample {
  readonly data: ReadonlyArray<{ readonly category: string; readonly value: number }>
}

const barSpec = defineChartExampleSpec<BarSample>({
  chartType: 'bar',
  echartsExampleUrl: echartsExample('bar-simple'),
  description: 'Department spend, ranked -- demonstrates a basic bar chart.',
  arbitrary: barChartArbitrary,
  notePrefix: 'Dept-Spend',
  toRows: sample =>
    sample.data.map(row => ({
      Department: row.category,
      Spend: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Department spend',
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (vintage theme)',
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (flipped axis)',
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (rotated labels)',
      viewType: 'bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, xAxisLabelRotate: 45 },
    },
  ],
})

const pictorialBarSpec = defineChartExampleSpec<BarSample>({
  chartType: 'pictorial-bar',
  echartsExampleUrl: echartsExample('pictorialBar-vehicle'),
  description:
    'Department spend, ranked -- demonstrates a pictorial bar chart with a custom symbol.',
  arbitrary: barChartArbitrary,
  notePrefix: 'Dept-Spend',
  toRows: sample =>
    sample.data.map(row => ({
      Department: row.category,
      Spend: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (pictorial bar)',
      viewType: 'pictorial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, symbol: 'rect', symbolClip: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (rounded rectangles)',
      viewType: 'pictorial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: {
        showLegend: true,
        symbol: 'roundRect',
        symbolClip: true,
        yAxisFormat: 'compact',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (vintage theme)',
      viewType: 'pictorial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, symbol: 'roundRect', symbolClip: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (flipped axis)',
      viewType: 'pictorial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, symbol: 'rect', symbolClip: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (diamond symbols)',
      viewType: 'pictorial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, symbol: 'diamond', symbolClip: true },
    },
  ],
})

const radialBarSpec = defineChartExampleSpec<BarSample>({
  chartType: 'radial-bar',
  echartsExampleUrl: echartsExample('bar-polar-real-estate'),
  description: 'Department spend, ranked -- demonstrates a radial bar chart.',
  arbitrary: barChartArbitrary,
  notePrefix: 'Dept-Spend',
  toRows: sample =>
    sample.data.map(row => ({
      Department: row.category,
      Spend: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (radial bar)',
      viewType: 'radial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (vintage theme)',
      viewType: 'radial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (flipped axis)',
      viewType: 'radial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (stacked)',
      viewType: 'radial-bar-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, stack: true },
    },
  ],
})

const roseSpec = defineChartExampleSpec<RoseSample>({
  chartType: 'rose',
  echartsExampleUrl: echartsExample('pie-roseType-simple'),
  description: 'Department spend, ranked -- demonstrates a rose chart.',
  arbitrary: roseChartArbitrary,
  notePrefix: 'Dept-Spend',
  toRows: sample =>
    sample.data.map(row => ({
      Department: row.category,
      Spend: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (rose)',
      viewType: 'rose-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      // legendPosition/legendOrient regression coverage (bck-bjg): rose
      // dropped these until it started spreading getCommonTransformerOptions().
      literalOptions: { showLegend: true, legendPosition: 'right' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (area)',
      viewType: 'rose-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: {
        showLegend: true,
        roseType: 'area',
        padAngle: 2,
        borderRadius: 4,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Department spend (vintage theme)',
      viewType: 'rose-chart',
      propBindings: {
        xAxisProp: 'note.Department',
        yAxisProp: 'note.Spend',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
  ],
})

interface StackedBarSample {
  readonly data: ReadonlyArray<{
    readonly quarter: string
    readonly region: string
    readonly revenue: number
  }>
}

const stackedBarSpec = defineChartExampleSpec<StackedBarSample>({
  chartType: 'stacked-bar',
  echartsExampleUrl: echartsExample('bar-stack'),
  description:
    'Quarterly revenue by region -- demonstrates a stacked bar chart with multiple series.',
  arbitrary: stackedBarChartArbitrary,
  notePrefix: 'Quarterly-Revenue',
  toRows: sample =>
    sample.data.map(row => ({
      Quarter: row.quarter,
      Region: row.region,
      Revenue: row.revenue,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Revenue by quarter (stacked)',
      viewType: 'stacked-bar-chart',
      propBindings: {
        xAxisProp: 'note.Quarter',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue by quarter (vintage theme)',
      viewType: 'stacked-bar-chart',
      propBindings: {
        xAxisProp: 'note.Quarter',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue by quarter (flipped axis)',
      viewType: 'stacked-bar-chart',
      propBindings: {
        xAxisProp: 'note.Quarter',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue by quarter (rotated labels)',
      viewType: 'stacked-bar-chart',
      propBindings: {
        xAxisProp: 'note.Quarter',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, xAxisLabelRotate: 45 },
    },
  ],
})

interface LineSample {
  readonly data: ReadonlyArray<{ readonly date: string; readonly value: number }>
}

const lineSpec = defineChartExampleSpec<LineSample>({
  chartType: 'line',
  echartsExampleUrl: echartsExample('line-simple'),
  description: 'Daily revenue trend -- demonstrates a basic line chart.',
  arbitrary: lineChartArbitrary,
  notePrefix: 'Revenue',
  toRows: sample =>
    sample.data.map(row => ({
      Date: Temporal.PlainDate.from(row.date),
      Revenue: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Revenue trend',
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true },
    },
    {
      // line-unique option combo: smooth the daily random walk into a curve
      // and drop the per-point symbols so the trend reads as one continuous
      // line -- neither toggle exists on the categorical bar path.
      fileName: 'Basic.base',
      viewName: 'Revenue trend (smoothed)',
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, smooth: true, showSymbol: false },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue trend (vintage theme)',
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue trend (flipped axis)',
      viewType: 'line-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Revenue trend (formatted dates)',
      viewType: 'line-chart',
      // Mirrors area/Formula.base (bck-g79): line is the simplest cartesian to
      // showcase a `formula.*`-bound x-axis. The raw ISO Date is pre-formatted
      // into "Month DD, YYYY" by a Bases-native formula upstream rather than a
      // chart-side format option, and the category axis plots the resulting
      // string. If the formula id didn't flow through getNestedValue, the
      // categories would render as raw ISO dates or 'Unknown'.
      formulas: { FormattedDate: 'Date.format("MMMM DD, YYYY")' },
      propBindings: {
        xAxisProp: 'formula.FormattedDate',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true },
    },
  ],
})

interface RadarSample {
  readonly data: ReadonlyArray<{
    readonly name: string
    readonly class: string
    readonly Strength: number
    readonly Dexterity: number
    readonly Constitution: number
    readonly Intelligence: number
    readonly Wisdom: number
    readonly Charisma: number
    readonly Agility: number
  }>
}

const radarSpec = defineChartExampleSpec<RadarSample>({
  chartType: 'radar',
  echartsExampleUrl: echartsExample('radar'),
  description: 'Character attribute comparison -- demonstrates a radar chart with multiple series.',
  arbitrary: radarChartArbitrary,
  notePrefix: 'Character',
  toRows: sample =>
    sample.data.map(row => ({
      Name: row.name,
      Class: row.class,
      Strength: row.Strength,
      Dexterity: row.Dexterity,
      Constitution: row.Constitution,
      Intelligence: row.Intelligence,
      Wisdom: row.Wisdom,
      Charisma: row.Charisma,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Character stats radar',
      viewType: 'radar-chart',
      propBindings: {
        xAxisProp: 'note.Name',
        metricProps:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
      },
      literalOptions: { showLegend: true },
      filters: ['note.Class != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Character stats radar (filled area)',
      viewType: 'radar-chart',
      propBindings: {
        xAxisProp: 'note.Name',
        metricProps:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
      },
      literalOptions: { showLegend: true, areaStyle: true },
      filters: ['note.Class != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Character stats radar (circular grid)',
      viewType: 'radar-chart',
      propBindings: {
        xAxisProp: 'note.Name',
        metricProps:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
      },
      literalOptions: { showLegend: true, shape: 'circle' },
      filters: ['note.Class != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Character stats radar (vintage theme)',
      viewType: 'radar-chart',
      propBindings: {
        xAxisProp: 'note.Name',
        metricProps:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
      filters: ['note.Class != null'],
    },
  ],
})

const PARALLEL_CLASSES = [
  'Warrior',
  'Wizard',
  'Rogue',
  'Ranger',
  'Cleric',
  'Bard',
  'Paladin',
  'Druid',
  'Monk',
  'Sorcerer',
  'Barbarian',
  'Warlock',
] as const

const PARALLEL_CHARACTER_NAMES = [
  'Conan',
  'Gandalf',
  'Locke',
  'Elowen',
  'Draven',
  'Tamsin',
  'Aric',
  'Lyra',
  'Boran',
  'Thorne',
  'Kaelen',
  'Morrigan',
  'Alis',
  'Baelor',
  'Corin',
  'Faelan',
  'Giselle',
  'Hawke',
  'Iselda',
  'Jareth',
  'Kallista',
  'Lorcan',
  'Mira',
  'Nyx',
] as const

interface ParallelSample {
  readonly data: ReadonlyArray<{
    readonly name: string
    readonly class: string
    readonly Strength: number
    readonly Dexterity: number
    readonly Constitution: number
    readonly Intelligence: number
    readonly Wisdom: number
    readonly Charisma: number
  }>
}

const parallelChartArbitrary: fc.Arbitrary<ParallelSample> = fc
  .subarray([...PARALLEL_CHARACTER_NAMES], { minLength: 16, maxLength: 24 })
  .chain(names => {
    return fc
      .tuple(
        ...names.map(() =>
          fc.tuple(
            fc.constantFrom(...PARALLEL_CLASSES),
            fc.integer({ min: 3, max: 18 }),
            fc.integer({ min: 3, max: 18 }),
            fc.integer({ min: 3, max: 18 }),
            fc.integer({ min: 3, max: 18 }),
            fc.integer({ min: 3, max: 18 }),
            fc.integer({ min: 3, max: 18 }),
          ),
        ),
      )
      .map(rolls => {
        const data = R.pipe(
          R.zip(names, rolls),
          R.map(
            ([
              name,
              [characterClass, strength, dexterity, constitution, intelligence, wisdom, charisma],
            ]) => ({
              name,
              class: characterClass,
              Strength: strength,
              Dexterity: dexterity,
              Constitution: constitution,
              Intelligence: intelligence,
              Wisdom: wisdom,
              Charisma: charisma,
            }),
          ),
        )

        return {
          data,
        }
      })
  })

const parallelSpec = defineChartExampleSpec<ParallelSample>({
  chartType: 'parallel',
  echartsExampleUrl: echartsExample('parallel-simple'),
  description:
    'Character attribute comparison grouped by class -- demonstrates a parallel-coordinates chart, reusing radarChartArbitrary.',
  arbitrary: parallelChartArbitrary,
  notePrefix: 'Character',
  toRows: sample =>
    sample.data.map(row => ({
      Name: row.name,
      Class: row.class,
      Strength: row.Strength,
      Dexterity: row.Dexterity,
      Constitution: row.Constitution,
      Intelligence: row.Intelligence,
      Wisdom: row.Wisdom,
      Charisma: row.Charisma,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Character stats (parallel)',
      viewType: 'parallel-chart',
      propBindings: {
        xProp:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
        seriesProp: 'note.Class',
      },
      literalOptions: { showLegend: true },
      filters: ['note.Class != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Character stats (smooth curves)',
      viewType: 'parallel-chart',
      propBindings: {
        xProp:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
        seriesProp: 'note.Class',
      },
      literalOptions: { showLegend: true, smooth: true },
      filters: ['note.Class != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Character stats (vintage theme)',
      viewType: 'parallel-chart',
      propBindings: {
        xProp:
          'note.Strength, note.Dexterity, note.Constitution, note.Intelligence, note.Wisdom, note.Charisma',
        seriesProp: 'note.Class',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
      filters: ['note.Class != null'],
    },
  ],
})

interface BoxplotSample {
  readonly data: ReadonlyArray<{
    readonly category: string
    readonly channel: string
    readonly value: number
  }>
}

const boxplotSpec = defineChartExampleSpec<BoxplotSample>({
  chartType: 'boxplot',
  echartsExampleUrl: echartsExample('boxplot-multi'),
  description: 'Product score distribution -- demonstrates a boxplot chart.',
  arbitrary: boxplotChartArbitrary,
  notePrefix: 'Product-Score',
  toRows: sample =>
    sample.data.map(row => ({
      Product: row.category,
      Channel: row.channel,
      Score: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Product score distribution',
      viewType: 'boxplot-chart',
      propBindings: {
        xAxisProp: 'note.Product',
        yAxisProp: 'note.Score',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Product score distribution by channel',
      viewType: 'boxplot-chart',
      propBindings: {
        xAxisProp: 'note.Product',
        yAxisProp: 'note.Score',
        seriesProp: 'note.Channel',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Product score distribution (titled)',
      viewType: 'boxplot-chart',
      propBindings: {
        xAxisProp: 'note.Product',
        yAxisProp: 'note.Score',
        seriesProp: 'note.Channel',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        title: 'Taste test scores',
        description: '24 scores for each product and sales channel',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Product score distribution (vintage theme)',
      viewType: 'boxplot-chart',
      propBindings: {
        xAxisProp: 'note.Product',
        yAxisProp: 'note.Score',
        seriesProp: 'note.Channel',
      },
      literalOptions: {
        showLegend: true,
        theme: 'Vintage',
      },
    },
  ],
})

interface HistogramSample {
  readonly data: ReadonlyArray<{ readonly value: number }>
}

const histogramSpec = defineChartExampleSpec<HistogramSample>({
  chartType: 'histogram',
  echartsExampleUrl: echartsExample('bar-histogram'),
  description: 'Request latency, grouped in ranges -- demonstrates a histogram chart.',
  arbitrary: histogramChartArbitrary,
  notePrefix: 'Request',
  toRows: sample =>
    sample.data.map(row => ({
      LatencyMs: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Request latency',
      viewType: 'histogram-chart',
      propBindings: {
        valueProp: 'note.LatencyMs',
      },
      literalOptions: {
        xAxisLabel: 'Latency (ms)',
        yAxisLabel: 'Requests',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Request latency (flipped axis)',
      viewType: 'histogram-chart',
      propBindings: {
        valueProp: 'note.LatencyMs',
      },
      literalOptions: {
        title: 'Request latency',
        description: 'Most requests are in one of two groups: fast or slow.',
        xAxisLabel: 'Latency',
        xAxisFormat: '{value} ms',
        yAxisLabel: 'Requests',
        flipAxis: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Request latency (vintage theme)',
      viewType: 'histogram-chart',
      propBindings: {
        valueProp: 'note.LatencyMs',
      },
      literalOptions: {
        xAxisLabel: 'Latency (ms)',
        yAxisLabel: 'Requests',
        theme: 'Vintage',
      },
    },
  ],
})

interface ParetoSample {
  readonly data: ReadonlyArray<{ readonly name: string; readonly value: number }>
}

const paretoSpec = defineChartExampleSpec<ParetoSample>({
  chartType: 'pareto',
  // No echartsExampleUrl: Pareto isn't a native ECharts series type (it's a
  // dual-axis bar+line combo this plugin composes itself) and the official
  // gallery (apache/echarts-examples) has no example titled/tagged "pareto"
  // -- confirmed against its full generated example list (bck-i9b.6).
  description:
    'Support tickets by cause, most frequent first, with the cumulative percentage -- demonstrates a pareto chart.',
  arbitrary: paretoChartArbitrary,
  notePrefix: 'Ticket-Cause',
  toRows: sample =>
    sample.data.map(row => ({
      Cause: row.name,
      Tickets: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket causes (pareto)',
      viewType: 'pareto-chart',
      propBindings: {
        xAxisProp: 'note.Cause',
        yAxisProp: 'note.Tickets',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket causes (titled)',
      viewType: 'pareto-chart',
      propBindings: {
        xAxisProp: 'note.Cause',
        yAxisProp: 'note.Tickets',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        title: 'Support tickets by cause',
        description: 'The first three causes give most of the tickets',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket causes (vintage theme)',
      viewType: 'pareto-chart',
      propBindings: {
        xAxisProp: 'note.Cause',
        yAxisProp: 'note.Tickets',
      },
      literalOptions: {
        showLegend: true,
        theme: 'Vintage',
      },
    },
  ],
})

interface WaterfallSample {
  readonly data: ReadonlyArray<{
    readonly step: string
    readonly value: number
    readonly isTotal: boolean
  }>
}

const waterfallSpec = defineChartExampleSpec<WaterfallSample>({
  chartType: 'waterfall',
  echartsExampleUrl: echartsExample('bar-waterfall'),
  description:
    'Budget waterfall -- demonstrates a waterfall chart with connector lines and absolute-total bars.',
  arbitrary: waterfallChartArbitrary,
  notePrefix: 'Budget-Step',
  toRows: sample =>
    sample.data.map(row => ({
      Step: row.step,
      Change: row.value,
      IsTotal: row.isTotal,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Budget waterfall',
      viewType: 'waterfall-chart',
      propBindings: {
        xAxisProp: 'note.Step',
        yAxisProp: 'note.Change',
        totalProp: 'note.IsTotal',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Budget waterfall (flipped axis)',
      viewType: 'waterfall-chart',
      propBindings: {
        xAxisProp: 'note.Step',
        yAxisProp: 'note.Change',
        totalProp: 'note.IsTotal',
      },
      literalOptions: { flipAxis: true, valueFormat: 'compact' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Budget waterfall (vintage theme)',
      viewType: 'waterfall-chart',
      propBindings: {
        xAxisProp: 'note.Step',
        yAxisProp: 'note.Change',
        totalProp: 'note.IsTotal',
      },
      literalOptions: { theme: 'Vintage' },
    },
    {
      // No totalProp: every row is treated as a delta, so the same notes render
      // without the absolute-total bars -- shows what the totalProp toggle
      // changes (the opening/closing balance steps become plain deltas).
      fileName: 'Basic.base',
      viewName: 'Budget waterfall (deltas only)',
      viewType: 'waterfall-chart',
      propBindings: {
        xAxisProp: 'note.Step',
        yAxisProp: 'note.Change',
      },
    },
  ],
})

interface SankeySample {
  readonly data: ReadonlyArray<{
    readonly source: string
    readonly target: string
    readonly users: number
  }>
}

const sankeySpec = defineChartExampleSpec<SankeySample>({
  chartType: 'sankey',
  echartsExampleUrl: echartsExample('sankey-simple'),
  description: 'Website visits from source to result -- demonstrates a sankey chart.',
  arbitrary: sankeyChartArbitrary,
  notePrefix: 'Funnel-Step',
  toRows: sample =>
    sample.data.map(row => ({
      Source: row.source,
      Target: row.target,
      Amount: row.users,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'User funnel flow (sankey)',
      viewType: 'sankey-chart',
      propBindings: {
        xAxisProp: 'note.Source',
        yAxisProp: 'note.Target',
        valueProp: 'note.Amount',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'User funnel flow (vertical)',
      viewType: 'sankey-chart',
      propBindings: {
        xAxisProp: 'note.Source',
        yAxisProp: 'note.Target',
        valueProp: 'note.Amount',
      },
      literalOptions: {
        echartsOption:
          '{"series":[{"orient":"vertical","top":"8%","bottom":"12%","nodeGap":60,"label":{"position":"bottom"}}]}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'User funnel flow (vintage theme)',
      viewType: 'sankey-chart',
      propBindings: {
        xAxisProp: 'note.Source',
        yAxisProp: 'note.Target',
        valueProp: 'note.Amount',
      },
      literalOptions: {
        theme: 'Vintage',
        title: 'Website visits in one week',
      },
    },
  ],
})

const chordSpec = defineChartExampleSpec<ChordSample>({
  chartType: 'chord',
  echartsExampleUrl: echartsExample('chord-simple'),
  description:
    'Support ticket handoffs between teams -- demonstrates a chord chart with flows in both directions.',
  arbitrary: chordChartArbitrary,
  notePrefix: 'Handoff',
  toRows: sample => sample.data.map(row => ({ From: row.from, To: row.to, Tickets: row.tickets })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket handoffs (chord)',
      viewType: 'chord-chart',
      propBindings: {
        sourceProp: 'note.From',
        targetProp: 'note.To',
        valueProp: 'note.Tickets',
      },
      literalOptions: {},
    },
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket handoffs with a side legend',
      viewType: 'chord-chart',
      propBindings: {
        sourceProp: 'note.From',
        targetProp: 'note.To',
        valueProp: 'note.Tickets',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'right',
        legendOrient: 'vertical',
        valueFormat: '{value} tickets',
        title: 'Ticket handoffs between support teams',
        description: 'One quarter of tickets that moved to a different team',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Support ticket handoffs (gradient ribbons)',
      viewType: 'chord-chart',
      propBindings: {
        sourceProp: 'note.From',
        targetProp: 'note.To',
        valueProp: 'note.Tickets',
      },
      literalOptions: {
        echartsOption: JSON.stringify(
          { series: [{ padAngle: 6, lineStyle: { color: 'gradient', opacity: 0.6 } }] },
          null,
          2,
        ),
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Large ticket handoffs',
      viewType: 'chord-chart',
      propBindings: {
        sourceProp: 'note.From',
        targetProp: 'note.To',
        valueProp: 'note.Tickets',
      },
      literalOptions: { showLegend: true },
      filters: ['note.Tickets >= 20'],
    },
  ],
})

const graphSpec = defineChartExampleSpec<GraphSample>({
  chartType: 'graph',
  echartsExampleUrl: echartsExample('graph-simple'),
  description:
    'Network topology across architectural tiers -- demonstrates a force-directed graph chart with categorized nodes and weighted edges.',
  arbitrary: graphChartArbitrary,
  notePrefix: 'Network-Link',
  toRows: sample =>
    sample.data.map(row => ({
      Source: row.source,
      Target: row.target,
      Amount: row.traffic,
      Zone: row.zone,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Network topology (graph)',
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
      fileName: 'Basic.base',
      viewName: 'Network topology by architectural tier',
      viewType: 'graph-chart',
      propBindings: {
        sourceProp: 'note.Source',
        targetProp: 'note.Target',
        valueProp: 'note.Amount',
        categoryProp: 'note.Zone',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'right',
        legendOrient: 'vertical',
        valueFormat: '{value} Gbps',
        title: 'Service Mesh & Network Topology',
        description: 'North-south and east-west traffic across 5 architectural tiers',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Network topology (vintage theme)',
      viewType: 'graph-chart',
      propBindings: {
        sourceProp: 'note.Source',
        targetProp: 'note.Target',
        valueProp: 'note.Amount',
        categoryProp: 'note.Zone',
      },
      literalOptions: {
        showLegend: true,
        theme: 'Vintage',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Network topology (per-node colors)',
      viewType: 'graph-chart',
      propBindings: {
        sourceProp: 'note.Source',
        targetProp: 'note.Target',
        valueProp: 'note.Amount',
      },
      literalOptions: {
        showLegend: false,
        valueFormat: '{value} Gbps',
      },
    },
  ],
})

interface LinesSample {
  readonly data: ReadonlyArray<{
    readonly start_x: number
    readonly start_y: number
    readonly end_x: number
    readonly end_y: number
    readonly vehicle: string
  }>
}

const linesSpec = defineChartExampleSpec<LinesSample>({
  chartType: 'lines',
  echartsExampleUrl: echartsExample('lines-airline'),
  description:
    'Delivery routes from two depots -- demonstrates a lines chart with start and end coordinates.',
  arbitrary: linesChartArbitrary,
  notePrefix: 'Route',
  toRows: sample =>
    sample.data.map(row => ({
      StartX: row.start_x,
      StartY: row.start_y,
      EndX: row.end_x,
      EndY: row.end_y,
      Vehicle: row.vehicle,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Route lines',
      viewType: 'lines-chart',
      propBindings: {
        xAxisProp: 'note.StartX',
        yAxisProp: 'note.StartY',
        end_x_prop: 'note.EndX',
        end_y_prop: 'note.EndY',
        seriesProp: 'note.Vehicle',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'East (km)',
        yAxisLabel: 'North (km)',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Route lines (curved)',
      viewType: 'lines-chart',
      propBindings: {
        xAxisProp: 'note.StartX',
        yAxisProp: 'note.StartY',
        end_x_prop: 'note.EndX',
        end_y_prop: 'note.EndY',
        seriesProp: 'note.Vehicle',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'East (km)',
        yAxisLabel: 'North (km)',
        echartsOption:
          '{"series":[{"lineStyle":{"curveness":0.25}},{"lineStyle":{"curveness":0.25}},{"lineStyle":{"curveness":0.25}}]}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Route lines (vintage theme)',
      viewType: 'lines-chart',
      propBindings: {
        xAxisProp: 'note.StartX',
        yAxisProp: 'note.StartY',
        end_x_prop: 'note.EndX',
        end_y_prop: 'note.EndY',
        seriesProp: 'note.Vehicle',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'East (km)',
        yAxisLabel: 'North (km)',
        theme: 'Vintage',
        legendPosition: 'bottom',
        title: 'Delivery routes from two depots',
      },
    },
  ],
})

interface HierarchySample {
  readonly data: ReadonlyArray<{ readonly path: string; readonly value: number }>
}

const treeSpec = defineChartExampleSpec<HierarchySample>({
  chartType: 'tree',
  echartsExampleUrl: echartsExample('tree-basic'),
  description:
    'Work breakdown of a website project -- demonstrates a tree chart with slash-delimited paths.',
  arbitrary: treeChartArbitrary,
  notePrefix: 'Task',
  toRows: sample =>
    sample.data.map(row => ({
      Path: row.path,
      Hours: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks tree',
      viewType: 'tree-chart',
      propBindings: {
        xAxisProp: 'note.Path',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks tree (top to bottom)',
      viewType: 'tree-chart',
      propBindings: {
        xAxisProp: 'note.Path',
      },
      literalOptions: {
        echartsOption:
          '{"series":[{"orient":"TB","top":"12%","bottom":"24%","label":{"position":"top","align":"center","verticalAlign":"bottom"},"leaves":{"label":{"position":"bottom","rotate":-90,"align":"left","verticalAlign":"middle"}}}]}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks tree (radial)',
      viewType: 'tree-chart',
      propBindings: {
        xAxisProp: 'note.Path',
      },
      literalOptions: {
        echartsOption: '{"series":[{"layout":"radial","top":"16%","bottom":"16%"}]}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks tree (vintage theme)',
      viewType: 'tree-chart',
      propBindings: {
        xAxisProp: 'note.Path',
      },
      literalOptions: {
        theme: 'Vintage',
        title: 'Website project tasks',
      },
    },
  ],
})

const sunburstSpec = defineChartExampleSpec<HierarchySample>({
  chartType: 'sunburst',
  echartsExampleUrl: echartsExample('sunburst-simple'),
  description:
    'Hours for each task of a website project -- demonstrates a sunburst chart with slash-delimited paths.',
  arbitrary: sunburstChartArbitrary,
  notePrefix: 'Task',
  toRows: sample =>
    sample.data.map(row => ({
      Path: row.path,
      Hours: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks sunburst',
      viewType: 'sunburst-chart',
      propBindings: {
        xAxisProp: 'note.Path',
        valueProp: 'note.Hours',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks sunburst (rings)',
      viewType: 'sunburst-chart',
      propBindings: {
        xAxisProp: 'note.Path',
        valueProp: 'note.Hours',
      },
      literalOptions: {
        title: 'Hours for each project task',
        echartsOption:
          '{"series":[{"radius":["14%","80%"],"center":["50%","54%"],"itemStyle":{"borderRadius":6,"borderWidth":3}}]}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project tasks sunburst (vintage theme)',
      viewType: 'sunburst-chart',
      propBindings: {
        xAxisProp: 'note.Path',
        valueProp: 'note.Hours',
      },
      literalOptions: {
        theme: 'Vintage',
      },
    },
  ],
})

const treemapSpec = defineChartExampleSpec<HierarchySample>({
  chartType: 'treemap',
  echartsExampleUrl: echartsExample('treemap-simple'),
  description:
    'Org headcount by division -- demonstrates a treemap over multi-root, slash-delimited hierarchical path data with area-proportional leaves.',
  arbitrary: treemapChartArbitrary,
  notePrefix: 'Org-Node',
  toRows: sample =>
    sample.data.map(row => ({
      Path: row.path,
      Value: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Org headcount treemap',
      viewType: 'treemap-chart',
      propBindings: {
        xAxisProp: 'note.Path',
        valueProp: 'note.Value',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Org headcount treemap (vintage theme)',
      viewType: 'treemap-chart',
      propBindings: {
        xAxisProp: 'note.Path',
        valueProp: 'note.Value',
      },
      literalOptions: {
        theme: 'Vintage',
        title: 'Headcount by division',
        description: 'A larger tile has more people.',
      },
    },
  ],
})

interface ScatterWithSeriesSample {
  readonly data: ReadonlyArray<{
    readonly x: number
    readonly y: number
    readonly continent: string
    readonly population: number
  }>
}

const scatterSpec = defineChartExampleSpec<ScatterWithSeriesSample>({
  chartType: 'scatter',
  echartsExampleUrl: echartsExample('scatter-simple'),
  description:
    'GDP vs life expectancy by continent -- demonstrates a scatter chart with a categorical series.',
  arbitrary: demographicScatterArbitrary,
  notePrefix: 'Country',
  toRows: sample =>
    sample.data.map(row => ({
      GDP: row.x,
      LifeExpectancy: row.y,
      Continent: row.continent,
      Population: row.population,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy',
      viewType: 'scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (thousand USD)',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy sized by population',
      viewType: 'scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
        sizeProp: 'note.Population',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (USD)',
        xAxisFormat: '{value}K',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
        legendPosition: 'right',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (vintage theme)',
      viewType: 'scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (thousand USD)',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
        theme: 'Vintage',
        title: 'Life expectancy and GDP per person',
      },
    },
  ],
})

interface ProjectSample {
  readonly data: ReadonlyArray<{
    readonly team: string
    readonly effortWeeks: number
    readonly valueScore: number
    readonly budget: number
  }>
}

const bubbleSpec = defineChartExampleSpec<ProjectSample>({
  chartType: 'bubble',
  echartsExampleUrl: echartsExample('bubble-gradient'),
  description:
    'Effort, value, and budget of projects -- demonstrates a bubble chart with size-encoded points.',
  arbitrary: bubbleChartArbitrary,
  notePrefix: 'Project',
  toRows: sample =>
    sample.data.map(row => ({
      Team: row.team,
      EffortWeeks: row.effortWeeks,
      ValueScore: row.valueScore,
      Budget: row.budget,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Project effort and value (bubble)',
      viewType: 'bubble-chart',
      propBindings: {
        xAxisProp: 'note.EffortWeeks',
        yAxisProp: 'note.ValueScore',
        sizeProp: 'note.Budget',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'Effort (weeks)',
        yAxisLabel: 'Value score',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project effort and value by team',
      viewType: 'bubble-chart',
      propBindings: {
        xAxisProp: 'note.EffortWeeks',
        yAxisProp: 'note.ValueScore',
        sizeProp: 'note.Budget',
        seriesProp: 'note.Team',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'Effort (weeks)',
        yAxisLabel: 'Value score',
        legendPosition: 'right',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Project effort and value (vintage theme)',
      viewType: 'bubble-chart',
      propBindings: {
        xAxisProp: 'note.EffortWeeks',
        yAxisProp: 'note.ValueScore',
        sizeProp: 'note.Budget',
        seriesProp: 'note.Team',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'Effort (weeks)',
        yAxisLabel: 'Value score',
        theme: 'Vintage',
        title: 'Projects by effort and value',
        description: 'A larger bubble has a larger budget',
      },
    },
  ],
})

// effect-scatter-chart-view.ts gives the raw sizeProp value to ECharts as the
// symbol size. The transformer must limit it. The "sized by population" view
// has values up to 1400, and e2e/effect-scatter-chart-rendering.e2e.ts uses that
// view as a regression test. Do not make the population values smaller.
const effectScatterSpec = defineChartExampleSpec<ScatterWithSeriesSample>({
  chartType: 'effect-scatter',
  echartsExampleUrl: echartsExample('scatter-effect'),
  description: 'GDP vs life expectancy by continent -- demonstrates an effect-scatter chart.',
  arbitrary: demographicScatterArbitrary,
  notePrefix: 'Country',
  toRows: sample =>
    sample.data.map(row => ({
      GDP: row.x,
      LifeExpectancy: row.y,
      Continent: row.continent,
      Population: row.population,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (effect scatter)',
      viewType: 'effect-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (thousand USD)',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy sized by population',
      viewType: 'effect-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        sizeProp: 'note.Population',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (thousand USD)',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (vintage theme)',
      viewType: 'effect-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: {
        showLegend: true,
        xAxisLabel: 'GDP per person (thousand USD)',
        yAxisLabel: 'Life expectancy (years)',
        echartsOption: '{"yAxis":{"min":50}}',
        theme: 'Vintage',
        legendPosition: 'bottom',
      },
    },
  ],
})

// polar-scatter.ts already normalizes sizeProp via visualMap (unlike
// effect-scatter.ts above), so sizeProp is safe to bind here -- no bug to
// preserve, this is just the ordinary working example.
const polarScatterSpec = defineChartExampleSpec<ScatterWithSeriesSample>({
  chartType: 'polar-scatter',
  echartsExampleUrl: echartsExample('scatter-polar-punchCard'),
  description:
    'GDP vs life expectancy by continent, sized by population -- demonstrates a polar-scatter chart with a normalized sizeProp.',
  arbitrary: demographicScatterArbitrary,
  notePrefix: 'Country',
  toRows: sample =>
    sample.data.map(row => ({
      GDP: row.x,
      LifeExpectancy: row.y,
      Continent: row.continent,
      Population: row.population,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (polar scatter)',
      viewType: 'polar-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
        sizeProp: 'note.Population',
      },
      literalOptions: {
        showLegend: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (equal sizes)',
      viewType: 'polar-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        title: 'Income and life expectancy',
        description: 'The angle shows GDP and the radius shows life expectancy.',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'GDP vs life expectancy (vintage theme)',
      viewType: 'polar-scatter-chart',
      propBindings: {
        xAxisProp: 'note.GDP',
        yAxisProp: 'note.LifeExpectancy',
        seriesProp: 'note.Continent',
        sizeProp: 'note.Population',
      },
      literalOptions: {
        showLegend: true,
        theme: 'Vintage',
      },
    },
  ],
})

interface PieSample {
  readonly data: ReadonlyArray<{ readonly name: string; readonly value: number }>
}

const pieSpec = defineChartExampleSpec<PieSample>({
  chartType: 'pie',
  echartsExampleUrl: echartsExample('pie-simple'),
  description: 'Sales by region -- demonstrates a basic pie chart.',
  arbitrary: pieChartArbitrary,
  notePrefix: 'Sales-Region',
  toRows: sample =>
    sample.data.map(row => ({
      Region: row.name,
      Revenue: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (pie)',
      viewType: 'pie-chart',
      propBindings: {
        xAxisProp: 'note.Region',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (donut)',
      viewType: 'pie-chart',
      propBindings: {
        xAxisProp: 'note.Region',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: {
        showLegend: true,
        innerRadius: '40%',
        outerRadius: '70%',
        padAngle: 5,
        borderRadius: 8,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (vintage theme)',
      viewType: 'pie-chart',
      propBindings: {
        xAxisProp: 'note.Region',
        yAxisProp: 'note.Revenue',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
  ],
})

interface FunnelSample {
  readonly data: ReadonlyArray<{ readonly step: string; readonly value: number }>
}

const funnelSpec = defineChartExampleSpec<FunnelSample>({
  chartType: 'funnel',
  echartsExampleUrl: echartsExample('funnel'),
  description: 'User journey funnel -- demonstrates a funnel chart with decreasing stage values.',
  arbitrary: funnelChartArbitrary,
  notePrefix: 'Funnel-Stage',
  toRows: sample =>
    sample.data.map(row => ({
      FunnelStage: row.step,
      Population: row.value,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'User journey funnel',
      viewType: 'funnel-chart',
      propBindings: {
        xAxisProp: 'note.FunnelStage',
        yAxisProp: 'note.Population',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'User journey funnel (flipped axis)',
      viewType: 'funnel-chart',
      propBindings: {
        xAxisProp: 'note.FunnelStage',
        yAxisProp: 'note.Population',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'User journey funnel (vintage theme)',
      viewType: 'funnel-chart',
      propBindings: {
        xAxisProp: 'note.FunnelStage',
        yAxisProp: 'note.Population',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
  ],
})

const gaugeSpec = defineChartExampleSpec<readonly GaugeSample[]>({
  chartType: 'gauge',
  echartsExampleUrl: echartsExample('gauge'),
  description:
    'Health log metrics -- demonstrates gauge charts with different aggregations and color bands.',
  arbitrary: gaugeChartArbitrary,
  notePrefix: 'Health-Log',
  toRows: (sample: readonly GaugeSample[]) =>
    sample.map((item, _idx) => ({
      Date: item.date,
      Steps: item.steps,
      Weight: item.weight,
      SleepScore: item.sleepScore,
      WaterIntake: item.waterIntake,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Daily step goal (average)',
      viewType: 'gauge-chart',
      propBindings: {
        yAxisProp: 'note.Steps',
      },
      literalOptions: {
        aggregation: 'avg',
        minVal: 0,
        maxVal: 12000,
        colorBands: '5000:#fd666d,9000:#fac858,12000:#91cc75',
        title: 'Daily Steps',
        description: 'Two-week daily average against 10,000 step target',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Current weight tracking (last)',
      viewType: 'gauge-chart',
      propBindings: {
        yAxisProp: 'note.Weight',
      },
      literalOptions: {
        aggregation: 'last',
        minVal: 60,
        maxVal: 90,
        colorBands: '68:#91cc75,75:#fac858,90:#fd666d',
        title: 'Current Weight',
        description: 'Latest weigh-in relative to target weight zone (kg)',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sleep quality score (vintage theme)',
      viewType: 'gauge-chart',
      propBindings: {
        yAxisProp: 'note.SleepScore',
      },
      literalOptions: {
        aggregation: 'avg',
        minVal: 0,
        maxVal: 100,
        theme: 'Vintage',
        colorBands: '60:#e6a23c,80:#409eff,100:#67c23a',
        title: 'Sleep Quality',
        description: 'Average sleep quality rating on vintage theme',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Period hydration total (sum)',
      viewType: 'gauge-chart',
      propBindings: {
        yAxisProp: 'note.WaterIntake',
      },
      literalOptions: {
        aggregation: 'sum',
        valueFormat: '{value} ml',
        minVal: 0,
        maxVal: 40000,
        colorBands: '15000:#fd666d,30000:#37a2da,40000:#67e0e3',
        title: 'Hydration Total',
        description: 'Total milliliters consumed across current tracking period',
      },
    },
  ],
})

interface HeatmapSample {
  readonly data: ReadonlyArray<{
    readonly day: string
    readonly hour: string
    readonly activity: number
  }>
}

const heatmapSpec = defineChartExampleSpec<HeatmapSample>({
  chartType: 'heatmap',
  echartsExampleUrl: echartsExample('heatmap-cartesian'),
  description:
    'Server load heatmap -- demonstrates a heatmap chart over a day x hour activity grid.',
  arbitrary: heatmapChartArbitrary,
  notePrefix: 'Server-Load',
  toRows: sample =>
    sample.data.map(row => ({
      Time: row.hour,
      Server: row.day,
      Load: row.activity,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Server load heatmap',
      viewType: 'heatmap-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        yAxisProp: 'note.Server',
        valueProp: 'note.Load',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Server load heatmap (vintage theme)',
      viewType: 'heatmap-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        yAxisProp: 'note.Server',
        valueProp: 'note.Load',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      // Demonstrates the visualMapColor override -- the same hook a future
      // theme layer would drive to re-tint the ramp. Swaps the default
      // sequential blue for a sequential green ramp (still one hue, light->
      // dark), proving magnitude coloring is data-driven, not hardcoded.
      fileName: 'Basic.base',
      viewName: 'Server load heatmap (green ramp)',
      viewType: 'heatmap-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        yAxisProp: 'note.Server',
        valueProp: 'note.Load',
      },
      literalOptions: {
        title: 'Server load by hour',
        description: 'A darker cell has a higher load.',
        visualMapColor: '#e5f5e0,#a1d99b,#41ab5d,#238b45,#005a32',
      },
    },
  ],
})

interface PolarLineSample {
  readonly data: ReadonlyArray<{
    readonly time: string
    readonly server: string
    readonly load: number
  }>
}

const polarLineSpec = defineChartExampleSpec<PolarLineSample>({
  chartType: 'polar-line',
  echartsExampleUrl: echartsExample('line-polar'),
  description:
    'Server load across time-of-day buckets -- demonstrates a polar-line chart over a time x server cross-product.',
  arbitrary: polarLineChartArbitrary,
  notePrefix: 'Server-Load',
  toRows: sample =>
    sample.data.map(row => ({
      Time: row.time,
      Server: row.server,
      Load: row.load,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Server load (polar line)',
      viewType: 'polar-line-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        valueProp: 'note.Load',
        seriesProp: 'note.Server',
      },
      // Explainability (bck-aie.27 feedback: "i dont know what to look for
      // here"). Polar-line has no cartesian axis chrome to lean on, so a title
      // + subtext state what's encoded; legend moves to the bottom so it
      // clears the top-left title.
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        title: 'Server load across time of day',
        description: 'Angle is time-of-day; distance from center is load. Each line is one server.',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Server load (polar line, vintage theme)',
      viewType: 'polar-line-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        valueProp: 'note.Load',
        seriesProp: 'note.Server',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        theme: 'Vintage',
        title: 'Server load across time of day',
        description: 'Vintage palette variant of the same time x server polar line.',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Total server load by time of day (stacked)',
      viewType: 'polar-line-chart',
      propBindings: {
        xAxisProp: 'note.Time',
        valueProp: 'note.Load',
        seriesProp: 'note.Server',
      },
      // Domain-specific variant: stack + areaStyle turns the per-server lines
      // into a filled composition, so the outer edge at each angle reads as
      // the fleet's total load for that time-of-day bucket.
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        stack: true,
        areaStyle: true,
        title: 'Total server load by time of day (stacked)',
        description:
          "Each server's load stacks on the others; the outer edge is the fleet total for that time bucket.",
      },
    },
  ],
})

interface CalendarSample {
  readonly data: ReadonlyArray<{ readonly date: string; readonly mood: number }>
}

const calendarSpec = defineChartExampleSpec<CalendarSample>({
  chartType: 'calendar',
  echartsExampleUrl: echartsExample('calendar-heatmap'),
  description:
    'Daily mood journal (1..5) -- demonstrates a calendar chart mapping a full year of daily values onto a sequential ramp.',
  arbitrary: calendarChartArbitrary,
  notePrefix: 'Mood-Day',
  toRows: sample =>
    sample.data.map(row => ({
      Date: Temporal.PlainDate.from(row.date),
      Mood: row.mood,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Mood calendar',
      viewType: 'calendar-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mood',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Mood calendar (vintage theme)',
      viewType: 'calendar-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mood',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      // Overrides the default sequential blue with a sequential green ramp
      // (still one hue, light->dark) -- the same visualMapColor hook a future
      // theme layer would drive, and the recognizable "activity calendar" tint.
      fileName: 'Basic.base',
      viewName: 'Mood calendar (green ramp)',
      viewType: 'calendar-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mood',
      },
      literalOptions: {
        showLegend: true,
        visualMapColor: '#e5f5e0,#a1d99b,#41ab5d,#238b45,#005a32',
      },
    },
  ],
})

interface CandlestickSample {
  readonly data: ReadonlyArray<{
    readonly date: string
    readonly open: number
    readonly close: number
    readonly low: number
    readonly high: number
  }>
}

const candlestickSpec = defineChartExampleSpec<CandlestickSample>({
  chartType: 'candlestick',
  echartsExampleUrl: echartsExample('candlestick-simple'),
  description: 'AAPL stock analysis -- demonstrates a candlestick chart.',
  arbitrary: candlestickChartArbitrary,
  notePrefix: 'AAPL-Day',
  toRows: sample =>
    sample.data.map(row => ({
      Date: Temporal.PlainDate.from(row.date),
      Open: row.open,
      Close: row.close,
      High: row.high,
      Low: row.low,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'AAPL stock analysis',
      viewType: 'candlestick-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        openProp: 'note.Open',
        closeProp: 'note.Close',
        highProp: 'note.High',
        lowProp: 'note.Low',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'AAPL stock analysis (vintage theme)',
      viewType: 'candlestick-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        openProp: 'note.Open',
        closeProp: 'note.Close',
        highProp: 'note.High',
        lowProp: 'note.Low',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'AAPL stock analysis (formatted dates)',
      viewType: 'candlestick-chart',
      // Date-axis enrichment (bck-g79), mirroring line/area's Formula.base: the
      // raw ISO Date is pre-formatted by a Bases-native formula upstream and the
      // candlestick's category x-axis plots the resulting "Mon DD, YYYY" string.
      formulas: { FormattedDate: 'Date.format("MMM DD, YYYY")' },
      propBindings: {
        xAxisProp: 'formula.FormattedDate',
        openProp: 'note.Open',
        closeProp: 'note.Close',
        highProp: 'note.High',
        lowProp: 'note.Low',
      },
      literalOptions: {
        title: 'AAPL daily prices',
        description: 'Each candle shows the open, high, low, and close price.',
        yAxisFormat: 'currency:USD',
      },
    },
  ],
})

interface StackedAreaSample {
  readonly data: ReadonlyArray<{
    readonly date: string
    readonly region: string
    readonly revenue: number
  }>
}

// area-chart is a rendering variant of line-chart, but ships a multi-series
// Month x Region dataset (not line's single-series random walk) so the
// stack toggle has real series to stack -- the overlapping "by region" view
// and the stacked view read the same notes, differing only in stack:true.
const areaSpec = defineChartExampleSpec<StackedAreaSample>({
  chartType: 'area',
  echartsExampleUrl: echartsExample('area-basic'),
  description:
    'Monthly revenue by region -- demonstrates a multi-series area chart, unstacked and stacked.',
  arbitrary: stackedAreaChartArbitrary,
  notePrefix: 'Area-Revenue',
  toRows: sample =>
    sample.data.map(row => ({
      Date: Temporal.PlainDate.from(row.date),
      Region: row.region,
      Revenue: row.revenue,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (area)',
      viewType: 'area-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (stacked area)',
      viewType: 'area-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, stack: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (vintage theme)',
      viewType: 'area-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (flipped axis)',
      viewType: 'area-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true, flipAxis: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Sales by region (formatted dates)',
      viewType: 'area-chart',
      // Feedback-driven variant: rather than a chart-side format option, the
      // x-axis binds to a Bases-native formula that pre-formats the raw ISO
      // Date into "January 01, 2024" upstream -- the user controls the
      // transform in Bases' own formula language, and the chart just plots the
      // resulting string category. Proves formula.* props flow through the
      // property picker unmodified (bck-g79).
      formulas: { FormattedDate: 'Date.format("MMMM DD, YYYY")' },
      propBindings: {
        xAxisProp: 'formula.FormattedDate',
        yAxisProp: 'note.Revenue',
        seriesProp: 'note.Region',
      },
      literalOptions: { showLegend: true },
    },
  ],
})

interface BulletSample {
  readonly data: ReadonlyArray<{
    readonly metric: string
    readonly value: number
    readonly target: number
    readonly rangeLow: number
    readonly rangeMid: number
    readonly rangeHigh: number
  }>
}

const bulletSpec = defineChartExampleSpec<BulletSample>({
  chartType: 'bullet',
  // No echartsExampleUrl: bullet charts aren't a native ECharts series type
  // (this plugin composes one from primitives) and the official gallery has
  // no example titled/tagged "bullet" -- confirmed against its full
  // generated example list (bck-i9b.6).
  description: 'KPI metrics against targets and range bands -- demonstrates a bullet chart.',
  arbitrary: bulletChartArbitrary,
  notePrefix: 'KPI',
  toRows: sample =>
    sample.data.map(row => ({
      Metric: row.metric,
      Value: row.value,
      Target: row.target,
      RangeLow: row.rangeLow,
      RangeMid: row.rangeMid,
      RangeHigh: row.rangeHigh,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'KPI bullet chart',
      viewType: 'bullet-chart',
      propBindings: {
        xAxisProp: 'note.Metric',
        valueProp: 'note.Value',
        targetProp: 'note.Target',
        rangeLowProp: 'note.RangeLow',
        rangeMidProp: 'note.RangeMid',
        rangeHighProp: 'note.RangeHigh',
      },
      literalOptions: {
        showLegend: true,
        yAxisLabel: 'Percent of goal',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'KPI bullet chart (flipped axis)',
      viewType: 'bullet-chart',
      propBindings: {
        xAxisProp: 'note.Metric',
        valueProp: 'note.Value',
        targetProp: 'note.Target',
        rangeLowProp: 'note.RangeLow',
        rangeMidProp: 'note.RangeMid',
        rangeHighProp: 'note.RangeHigh',
      },
      literalOptions: {
        showLegend: true,
        yAxisLabel: 'Percent of goal',
        yAxisFormat: '{value}%',
        flipAxis: true,
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'KPI bullet chart (vintage theme)',
      viewType: 'bullet-chart',
      propBindings: {
        xAxisProp: 'note.Metric',
        valueProp: 'note.Value',
        targetProp: 'note.Target',
        rangeLowProp: 'note.RangeLow',
        rangeMidProp: 'note.RangeMid',
        rangeHighProp: 'note.RangeHigh',
      },
      literalOptions: {
        showLegend: true,
        yAxisLabel: 'Percent of goal',
        theme: 'Vintage',
        legendPosition: 'bottom',
        title: 'Results of the quarter',
      },
    },
  ],
})

interface GanttSample {
  readonly data: ReadonlyArray<{
    readonly task: string
    readonly phase: string
    readonly project: string
    readonly start: string
    readonly end: string
  }>
}

const ganttSpec = defineChartExampleSpec<GanttSample>({
  chartType: 'gantt',
  echartsExampleUrl: echartsExample('custom-gantt-flight'),
  description:
    'Product delivery timeline -- each deliverable runs through Plan/Develop/Test/Release phases, demonstrating a multi-color phased gantt chart.',
  arbitrary: ganttChartArbitrary,
  notePrefix: 'Task',
  toRows: sample =>
    sample.data.map(row => ({
      Task: row.task,
      Phase: row.phase,
      Start: Temporal.PlainDate.from(row.start),
      End: Temporal.PlainDate.from(row.end),
      Project: row.project,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Delivery timeline by phase',
      viewType: 'gantt-chart',
      propBindings: {
        taskProp: 'note.Task',
        startProp: 'note.Start',
        endProp: 'note.End',
        seriesProp: 'note.Phase',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Delivery timeline by project',
      viewType: 'gantt-chart',
      propBindings: {
        taskProp: 'note.Task',
        startProp: 'note.Start',
        endProp: 'note.End',
        seriesProp: 'note.Project',
      },
      literalOptions: { showLegend: true },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Delivery timeline (vintage theme)',
      viewType: 'gantt-chart',
      propBindings: {
        taskProp: 'note.Task',
        startProp: 'note.Start',
        endProp: 'note.End',
        seriesProp: 'note.Phase',
      },
      literalOptions: { showLegend: true, theme: 'Vintage' },
    },
    {
      fileName: 'Basic.base',
      viewName: 'Delivery timeline (quarter-labeled axis)',
      viewType: 'gantt-chart',
      // Gantt's time axis is a computed value axis of epoch-ms, not a bound
      // property, so area/Formula.base's pattern (bind an axis prop to a
      // Date.format() display string) can't drive it -- a formatted string
      // wouldn't parse back to a timestamp. Two things stand in for it here:
      // (1) xAxisFormat renders friendly "YYYY-Q" ticks on the time axis, and
      // (2) seriesProp binds to a formula.* computed column, proving formula
      // resolution flows through the gantt property pickers (bck-g79).
      formulas: { StartMonth: 'Start.format("MMM YYYY")' },
      propBindings: {
        taskProp: 'note.Task',
        startProp: 'note.Start',
        endProp: 'note.End',
        seriesProp: 'formula.StartMonth',
      },
      literalOptions: { showLegend: true, xAxisFormat: 'YYYY-[Q]Q' },
    },
  ],
})

interface ThemeRiverSample {
  readonly data: ReadonlyArray<{
    readonly date: string
    readonly topic: string
    readonly mentions: number
  }>
}

const themeRiverSpec = defineChartExampleSpec<ThemeRiverSample>({
  chartType: 'theme-river',
  echartsExampleUrl: echartsExample('themeRiver-basic'),
  description:
    'News topic mentions over a month -- demonstrates a theme river chart over a date x topic cross-product.',
  arbitrary: themeRiverChartArbitrary,
  notePrefix: 'News-Day',
  toRows: sample =>
    sample.data.map(row => ({
      Date: Temporal.PlainDate.from(row.date),
      Topic: row.topic,
      Mentions: row.mentions,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'News topics river',
      viewType: 'theme-river-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mentions',
        seriesProp: 'note.Topic',
      },
      // Explainability (bck-aie.33 feedback: "never seen this chart... cant
      // provide feedback yet"). A title + subtext state what a theme river
      // encodes so a first-time reader knows what to look for; the legend
      // moves to the bottom so it clears the top-left title.
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        title: 'News topics over time',
        description:
          "Each band is a topic; its thickness is that day's mention count. Bands stack to show total news volume.",
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'News topics river (vintage theme)',
      viewType: 'theme-river-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mentions',
        seriesProp: 'note.Topic',
      },
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        theme: 'Vintage',
        title: 'News topics over time',
        description: 'Vintage palette variant of the same date x topic river.',
      },
    },
    {
      fileName: 'Basic.base',
      viewName: 'News topics river (vertical)',
      viewType: 'theme-river-chart',
      propBindings: {
        xAxisProp: 'note.Date',
        valueProp: 'note.Mentions',
        seriesProp: 'note.Topic',
      },
      // flipAxis pivots the river to a vertical time flow -- the themeRiver
      // analog of the flipped-axis variant every enrichable chart ships.
      literalOptions: {
        showLegend: true,
        legendPosition: 'bottom',
        flipAxis: true,
        title: 'News topics over time (vertical)',
        description: 'Time runs top to bottom; bands spread horizontally.',
      },
    },
  ],
})

const mapSpec = defineChartExampleSpec<MapSample>({
  chartType: 'map',
  echartsExampleUrl: echartsExample('map-usa'),
  description:
    'Chicago landmarks by event count -- demonstrates a map chart over a real GeoJSON asset.',
  arbitrary: mapChartArbitrary,
  notePrefix: 'Chicago-Landmark',
  toRows: sample =>
    sample.data.map(row => ({
      Landmark: row.landmark,
      Category: row.category,
      Season: row.season,
      EventType: row.eventType,
      EventCount: row.eventCount,
      Attendance: row.attendance,
      Rating: row.rating,
      TicketPrice: row.ticketPrice,
      Latitude: row.lat,
      Longitude: row.lon,
    })),
  variants: [
    {
      fileName: 'Basic.base',
      viewName: 'Chicago landmarks by event count',
      viewType: 'map-chart',
      propBindings: {
        regionProp: 'note.Landmark',
        valueProp: 'note.EventCount',
      },
      literalOptions: {
        mapFile: 'map/assets/chicago-landmarks.geo.json',
        xAxisLabel: 'Chicago landmarks',
        title: 'Chicago Landmarks by Event Count',
        description: 'Annual scheduled events across major Chicago cultural and civic landmarks',
      },
      filters: ['note.Landmark != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Chicago landmarks by annual attendance (warm ramp)',
      viewType: 'map-chart',
      propBindings: {
        regionProp: 'note.Landmark',
        valueProp: 'note.Attendance',
      },
      literalOptions: {
        mapFile: 'map/assets/chicago-landmarks.geo.json',
        visualMapColor: '#fff7bc,#fec44f,#fe9929,#cc4c02,#662506',
        valueFormat: 'compact',
        title: 'Annual Landmark Attendance',
        description: 'Total annual event visitors encoded on a sequential warm amber-to-brown ramp',
      },
      filters: ['note.Landmark != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Chicago landmarks by visitor rating (vintage theme)',
      viewType: 'map-chart',
      propBindings: {
        regionProp: 'note.Landmark',
        valueProp: 'note.Rating',
      },
      literalOptions: {
        mapFile: 'map/assets/chicago-landmarks.geo.json',
        theme: 'Vintage',
        visualMapMin: 4,
        visualMapMax: 5,
        title: 'Landmark Visitor Satisfaction',
        description: 'Average visitor rating (4.0 to 5.0 scale) rendered with the Vintage theme',
      },
      filters: ['note.Landmark != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Chicago landmarks by ticket price (piecewise vertical)',
      viewType: 'map-chart',
      propBindings: {
        regionProp: 'note.Landmark',
        valueProp: 'note.TicketPrice',
      },
      literalOptions: {
        mapFile: 'map/assets/chicago-landmarks.geo.json',
        visualMapType: 'piecewise',
        visualMapOrient: 'vertical',
        visualMapColor: '#e0f3db,#a8ddb5,#4eb3d3,#0868ac',
        valueFormat: 'currency:USD',
        title: 'Average Event Ticket Price by Landmark',
        description:
          'Piecewise vertical visual map banding landmarks by average ticket price (USD)',
      },
      filters: ['note.Landmark != null'],
    },
    {
      fileName: 'Basic.base',
      viewName: 'Peak summer festival & park landmarks',
      viewType: 'map-chart',
      propBindings: {
        regionProp: 'note.Landmark',
        valueProp: 'note.Attendance',
      },
      literalOptions: {
        mapFile: 'map/assets/chicago-landmarks.geo.json',
        visualMapColor: '#edf8fb,#b2e2e2,#66c2a4,#2ca25f,#006d2c',
        valueFormat: 'compact',
        title: 'Peak Summer Lakefront Landmarks',
        description:
          'Filtered to Peak Summer outdoor venues highlighting seasonal attendance concentration',
      },
      filters: ['note.Landmark != null', 'note.Season == "Peak Summer"'],
    },
  ],
})

export const registry: readonly ChartExampleSpec[] = [
  barSpec,
  lineSpec,
  radarSpec,
  parallelSpec,
  stackedBarSpec,
  pictorialBarSpec,
  radialBarSpec,
  roseSpec,
  boxplotSpec,
  histogramSpec,
  paretoSpec,
  waterfallSpec,
  sankeySpec,
  chordSpec,
  graphSpec,
  linesSpec,
  treeSpec,
  sunburstSpec,
  treemapSpec,
  scatterSpec,
  bubbleSpec,
  effectScatterSpec,
  polarScatterSpec,
  pieSpec,
  funnelSpec,
  gaugeSpec,
  heatmapSpec,
  polarLineSpec,
  calendarSpec,
  candlestickSpec,
  areaSpec,
  bulletSpec,
  ganttSpec,
  themeRiverSpec,
  mapSpec,
  ...galleryRecipes.map(recipe => recipe.spec),
]
