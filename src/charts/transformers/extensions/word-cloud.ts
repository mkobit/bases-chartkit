import type { EChartsOption, SeriesOption } from 'echarts'
import * as R from 'remeda'
import type { BaseTransformerOptions, BasesData } from '../base'
import { extractRowMetadata, getNestedValue, safeToString } from '../bases-values'

import { getCategoricalColor, getParamKey } from '../palette'
import { COLOR_TOKENS, STYLE_TOKENS } from '../tokens'

export interface WordCloudTransformerOptions extends BaseTransformerOptions {
  readonly shape?:
    'circle' | 'cardioid' | 'diamond' | 'triangle-forward' | 'triangle' | 'pentagon' | 'star'
  readonly gridSize?: number
  readonly sizeRangeMin?: number
  readonly sizeRangeMax?: number
  readonly rotationRangeMin?: number
  readonly rotationRangeMax?: number
  readonly rotationStep?: number
}

interface WordCloudDataPoint {
  readonly name: string
  readonly value: number
  readonly rowIndex: number
  readonly filePath?: string
}

export function createWordCloudChartOption(
  data: BasesData,
  nameProp: string,
  valueProp: string,
  options?: WordCloudTransformerOptions,
): EChartsOption {
  const normalizedData: ReadonlyArray<WordCloudDataPoint> = R.pipe(
    data,
    R.map((item, index): WordCloudDataPoint => {
      const name = safeToString(getNestedValue(item, nameProp))
      const value = Number(getNestedValue(item, valueProp))
      const meta = extractRowMetadata(item, index)
      return {
        name: name || 'Unknown',
        value: Number.isNaN(value) ? 0 : value,
        rowIndex: meta.rowIndex,
        ...(meta.filePath !== undefined ? { filePath: meta.filePath } : {}),
      }
    }),
    R.filter(item => item.value > 0),
  )

  const seriesItem: {
    readonly type: 'wordCloud'
    readonly gridSize: number
    readonly sizeRange: readonly [number, number]
    readonly rotationRange: readonly [number, number]
    readonly rotationStep: number
    readonly shape: WordCloudTransformerOptions['shape']
    readonly drawOutOfBound: boolean
    readonly textStyle: {
      readonly fontFamily: string
      readonly fontWeight: string
      readonly color: (params: unknown) => string
    }
    readonly emphasis: {
      readonly focus: string
      readonly textStyle: {
        readonly shadowBlur: number
        readonly shadowColor: string
      }
    }
    readonly data: readonly WordCloudDataPoint[]
  } = {
    type: 'wordCloud' as const,
    gridSize: options?.gridSize ?? 2,
    sizeRange: [options?.sizeRangeMin ?? 12, options?.sizeRangeMax ?? 60],
    rotationRange: [options?.rotationRangeMin ?? -90, options?.rotationRangeMax ?? 90],
    rotationStep: options?.rotationStep ?? 45,
    shape: options?.shape ?? 'circle',
    drawOutOfBound: false,
    textStyle: {
      fontFamily: 'sans-serif',
      fontWeight: 'bold',
      color: (params: unknown) => getCategoricalColor(getParamKey(params)),
    },
    emphasis: {
      focus: 'self',
      textStyle: {
        shadowBlur: STYLE_TOKENS.shadowBlur.standard,
        shadowColor: COLOR_TOKENS.chrome.shadows.darkMuted,
      },
    },
    data: normalizedData,
  }

  return {
    tooltip: {
      show: true,
    },
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions, no-restricted-syntax -- echarts-wordcloud's WordCloudSeriesOption augments echarts' internal RegisteredSeriesOption module path, which doesn't resolve through the public 'echarts' import; bridge to the wordCloud series shape directly.
    series: [seriesItem as unknown as SeriesOption],
  }
}
