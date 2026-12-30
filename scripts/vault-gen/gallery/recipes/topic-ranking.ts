import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const MONTHS = R.range(1, 11).map(month => `2025-${String(month).padStart(2, '0')}`)
const TOPICS = ['Cooking', 'Gardening', 'History', 'Music', 'Photography', 'Travel'] as const

const TOPIC_RANKING_OPTION = toYamlOption({
  dataset: filterDatasets('note.Topic', TOPICS),
  tooltip: { trigger: 'item' },
  grid: { left: 60, right: 116, top: 40, bottom: 56 },
  xAxis: {
    type: 'category',
    name: 'Month',
    nameLocation: 'middle',
    nameGap: 32,
    boundaryGap: false,
    axisLabel: { hideOverlap: true },
  },
  yAxis: {
    type: 'value',
    name: 'Rank',
    nameLocation: 'start',
    inverse: true,
    interval: 1,
    min: 1,
    max: TOPICS.length,
    axisLabel: { margin: 16 },
  },
  series: TOPICS.map(topic => ({
    type: 'line',
    name: topic,
    datasetId: toDatasetId(topic),
    smooth: true,
    symbol: 'circle',
    symbolSize: 14,
    lineStyle: { width: 4 },
    emphasis: { focus: 'series' },
    endLabel: { show: true, formatter: '{a}', distance: 14 },
    encode: { x: 'note.Month', y: 'note.Rank', tooltip: ['note.Month', 'note.Rank'] },
  })),
})

function swapWithNext(order: readonly string[], index: number): readonly string[] {
  return order.map((topic, position) =>
    position === index
      ? (order[index + 1] ?? topic)
      : position === index + 1
        ? (order[index] ?? topic)
        : topic,
  )
}

// Each month swaps some neighbors, so a rank changes in small steps.
export const topicRanking = defineGalleryRecipe<readonly (readonly number[])[]>({
  id: 'topic-ranking',
  sourceIds: ['bump-chart'],
  categories: ['line'],
  description: 'The monthly rank of each note topic, with rank 1 at the top.',
  notePrefix: 'Rank',
  arbitrary: fc.array(
    fc.uniqueArray(fc.integer({ min: 0, max: TOPICS.length - 2 }), { minLength: 1, maxLength: 3 }),
    { minLength: MONTHS.length, maxLength: MONTHS.length },
  ),
  toRows: swaps =>
    R.pipe(
      swaps,
      R.mapWithFeedback(
        (order: readonly string[], monthSwaps: readonly number[]): readonly string[] =>
          monthSwaps.reduce(swapWithNext, order),
        TOPICS,
      ),
      orders => R.zip(MONTHS, orders),
      R.flatMap(([month, order]) =>
        TOPICS.map(topic => ({ Month: month, Topic: topic, Rank: order.indexOf(topic) + 1 })),
      ),
    ),
  view: {
    viewName: 'Topic ranking',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: TOPIC_RANKING_OPTION },
  },
})
