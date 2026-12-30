import * as echarts from 'echarts'

type MeasureText = (text: string, font?: string) => { readonly width: number }

const DEFAULT_FONT = '12px sans-serif'
const ASCII_CHARACTERS = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code))

/**
 * ECharts measures the ASCII characters of each font and times this work. When
 * the computer is busy and the work is slow, ECharts uses the width of "a" for
 * all characters, and labels then wrap at the wrong position. This measures the
 * characters before ECharts starts its timer, so that the timed work is only a
 * lookup.
 */
export class CharacterWidthCache {
  private readonly measure: MeasureText
  private readonly widthsByFont = new Map<string, ReadonlyMap<string, number>>()

  constructor(measure: MeasureText) {
    this.measure = measure
  }

  readonly measureText: MeasureText = (text, font = DEFAULT_FONT) => {
    const width = this.getWidths(font).get(text)
    return width === undefined ? this.measure(text, font) : { width }
  }

  private getWidths(font: string): ReadonlyMap<string, number> {
    const known = this.widthsByFont.get(font)
    if (known) {
      return known
    }
    const widths = new Map(ASCII_CHARACTERS.map(char => [char, this.measure(char, font).width]))
    this.widthsByFont.set(font, widths)
    return widths
  }
}

export function installTextMeasurement(): void {
  const context = document.createElement('canvas').getContext('2d')
  if (!context) {
    return
  }
  const cache = new CharacterWidthCache((text, font = DEFAULT_FONT) => {
    Reflect.set(context, 'font', font)
    return context.measureText(text)
  })
  echarts.setPlatformAPI({ measureText: cache.measureText })
}
