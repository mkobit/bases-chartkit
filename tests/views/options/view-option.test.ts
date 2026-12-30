import { describe, expect, it } from 'bun:test'
import {
  choiceOption,
  numberOption,
  openChoiceOption,
  readOption,
  sizeOption,
  toggleOption,
  type ViewOption,
} from '../../../src/views/options/view-option'

const TEXTS = { label: () => 'Label', description: 'Description' }

function read<Value>(option: ViewOption<string, Value>, value: unknown): Value | undefined {
  return readOption({ get: () => value }, option)
}

describe('readOption', () => {
  it.each([
    [5, 5],
    ['5', 5],
    [' -1.5 ', -1.5],
    ['1e3', 1000],
    ['', undefined],
    ['5px', undefined],
    [Number.NaN, undefined],
    [true, undefined],
    [undefined, undefined],
  ])('reads the number option %p as %p', (value, expected) => {
    expect(read(numberOption({ ...TEXTS, key: 'amount' }), value)).toBe(expected)
  })

  it('reads a number that is outside the documented limits', () => {
    expect(read(numberOption({ ...TEXTS, key: 'opacity', maximum: 1 }), 2)).toBe(2)
  })

  it.each([
    [20, 20],
    ['40%', '40%'],
    ['20', '20'],
    ['', undefined],
    [null, undefined],
  ])('reads the size option %p as %p', (value, expected) => {
    expect(read(sizeOption({ ...TEXTS, key: 'size' }), value)).toBe(expected)
  })

  it.each([
    ['left', 'left'],
    ['LEFT', undefined],
    ['toString', undefined],
    [1, undefined],
  ] as const)('reads the choice option %p as %p', (value, expected) => {
    const option = choiceOption({
      ...TEXTS,
      key: 'side',
      choices: { left: () => 'Left', right: () => 'Right' },
    })
    expect(read(option, value)).toBe(expected)
  })

  it('reads other text of an open choice option', () => {
    const option = openChoiceOption({
      ...TEXTS,
      key: 'symbol',
      choices: { circle: () => 'Circle' },
      otherText: '^path://',
    })
    expect(read(option, 'path://M0 0')).toBe('path://M0 0')
  })

  it('does not read text as a toggle', () => {
    expect(read(toggleOption({ ...TEXTS, key: 'smooth' }), 'true')).toBeUndefined()
  })
})
