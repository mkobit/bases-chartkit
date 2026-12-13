# Localization (i18n)

## Principles
1.  **Source of truth**: `src/lang/locales/en.json` contains all valid translation keys.
2.  **Type safety**: TypeScript validates all `t('key')` calls against this file at build time. Missing keys cause errors.

## Usage
Add keys to `en.json`, then import `t` from [text.ts](text.ts):

```typescript
// en.json: { "settings": { "title": "My Settings" } }
import { t } from '../lang/text'

const title = t('settings.title')
```
