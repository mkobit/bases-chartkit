import { afterEach, describe, expect, it } from 'bun:test'
import { getChartLocale, initializeI18n } from '../src/lang/i18n'
import { t } from '../src/lang/text'
import en from '../src/lang/locales/en.json'
import zh from '../src/lang/locales/zh.json'

/** Lists each key with the `{{placeholders}}` in its text. */
function placeholdersByKey(node: object, prefix = ''): Readonly<Record<string, readonly string[]>> {
  return Object.entries(node).reduce(
    (keys, [name, value]: [string, unknown]) => ({
      ...keys,
      ...(typeof value === 'object' && value !== null
        ? placeholdersByKey(value, `${prefix}${name}.`)
        : { [prefix + name]: (String(value).match(/\{\{.*?\}\}/g) ?? []).toSorted() }),
    }),
    {},
  )
}

function emptyTexts(node: object): readonly string[] {
  return Object.values(node).flatMap((value: unknown) =>
    typeof value === 'object' && value !== null
      ? emptyTexts(value)
      : String(value).trim() === ''
        ? ['empty']
        : [],
  )
}

describe('localization', () => {
  // Other test files use the English text.
  afterEach(() => initializeI18n())

  it.each([['zh', zh]])(
    'gives %s the same keys and placeholders as English',
    (_language, locale) => {
      expect(placeholdersByKey(locale)).toEqual(placeholdersByKey(en))
      expect(emptyTexts(locale)).toEqual([])
    },
  )

  it('shows the text and the chart dates in the language of Obsidian', async () => {
    await initializeI18n('zh')
    expect(t('views.pie.name')).toBe('饼图')
    expect(t('views.common.rows_truncated', { shown: '1', total: '2' })).toBe(
      '显示前 1 条笔记，共 2 条。',
    )
    expect(getChartLocale()).toBe('ZH')
  })

  it.each(['en', 'en-GB', 'zh-TW', 'fr'])(
    'uses English when the language is %s',
    async language => {
      await initializeI18n(language)
      expect(t('views.pie.name')).toBe('Pie chart')
      expect(getChartLocale()).toBe('EN')
    },
  )
})
