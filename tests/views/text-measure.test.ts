import { expect, mock, test } from 'bun:test'
import { CharacterWidthCache } from '../../src/views/text-measure'

test('measures all ASCII characters on the first use of a font, and gives the same widths', () => {
  const measure = mock((text: string, font?: string) => ({
    width: text.length * 10 + text.charCodeAt(0) / 1000 + (font === 'bold' ? 1 : 0),
  }))
  const { measureText } = new CharacterWidthCache(measure)

  // ECharts measures this character before it starts its timer.
  expect(measureText('国', 'normal').width).toBe(measure('国', 'normal').width)
  const callsBeforeLookup = measure.mock.calls.length

  const characters = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code))
  const widths = characters.map(char => measureText(char, 'normal').width)
  expect(measure).toHaveBeenCalledTimes(callsBeforeLookup)
  expect(widths).toEqual(characters.map(char => measure(char, 'normal').width))

  expect(measureText('a', 'bold').width).toBe(measure('a', 'bold').width)
  expect(measureText('two words', 'normal').width).toBe(measure('two words', 'normal').width)
})
