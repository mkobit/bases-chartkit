# Localization (i18n)

- [en.json](locales/en.json) is the source of truth for translation keys.
- TypeScript checks all `t('key')` calls against [en.json](locales/en.json) at build time.
- Add new keys to [en.json](locales/en.json), then import `t` from [text.ts](text.ts).
