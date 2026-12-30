import i18next from 'i18next'
import en from './locales/en.json'
import zh from './locales/zh.json'

const DEFAULT_LANGUAGE = 'en'

/** Starts the translations. A language without a locale file uses English. */
export async function initializeI18n(language = DEFAULT_LANGUAGE): Promise<void> {
  await i18next.init({
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    // Without this, Traditional Chinese (`zh-TW`) would use the Simplified Chinese text.
    load: 'currentOnly',
    // The plugin shows the texts as plain text, so HTML codes such as `&quot;` are incorrect.
    interpolation: { escapeValue: false },
    resources: {
      en: { translation: en },
      zh: { translation: zh },
    },
  })
}

/** The name of the ECharts locale for month names and other built-in text. */
export function getChartLocale(language = i18next.language): 'EN' | 'ZH' {
  return language === 'zh' ? 'ZH' : 'EN'
}
