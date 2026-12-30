# Localization (i18n)

- [en.json](locales/en.json) is the source of truth for translation keys.
- TypeScript checks all `t('key')` calls against [en.json](locales/en.json) at build time.
- Add new keys to [en.json](locales/en.json) and to each other file in [locales](locales/), then import `t` from [text.ts](text.ts).
- `tests/lang.test.ts` fails if a locale file does not have the same keys and `{{placeholders}}` as [en.json](locales/en.json).
- The language comes from Obsidian (`getLanguage()`). A language without a locale file uses English.

## Add a language

1. Copy [en.json](locales/en.json) to `locales/<code>.json`. Use a [language code of Obsidian](https://github.com/obsidianmd/obsidian-translations#existing-languages).
2. Translate the values. Do not translate option values such as `currency:USD`, property names, or `{{placeholders}}`. Use the words of the Obsidian app for "note" and "property", and the words of the ECharts documentation for chart types.
3. Add the file to `resources` in [i18n.ts](i18n.ts) and to `tests/lang.test.ts`. If ECharts has a [locale for the language](https://github.com/apache/echarts/tree/master/src/i18n), register it and return its name from `getChartLocale`.
