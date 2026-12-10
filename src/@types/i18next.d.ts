import 'i18next'
import type en from '../lang/locales/en.json'

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T

declare module 'i18next' {
  interface CustomTypeOptions {
    readonly defaultNS: 'translation'
    readonly resources: {
      readonly translation: DeepReadonly<typeof en>
    }
  }
}
