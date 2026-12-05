# Multilingual strategy

English is the provisional initial language. Phase 01 prepares the architecture; full multilingual
functionality is out of scope.

## Two separate concerns

|           | Interface translations                         | Knowledge-content translations                                        |
| --------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| What      | Buttons, labels, messages, metadata            | Articles, chapters, timelines, sources                                |
| Where     | `apps/web/lib/i18n/dictionaries/<locale>.json` | PostgreSQL (designed in a later phase)                                |
| Who edits | Developers / translators via pull requests     | Contributors and editors through Governance                           |
| Fallback  | Reference dictionary (English)                 | Explicit per-content availability. Never machine-substituted silently |

These must never share a storage mechanism. UI strings are versioned with the code. Content
translations are data with their own review and verification workflow.

## Implemented foundation

- **Language-aware routing.** Every page lives under `/{locale}` (`app/[locale]`). `proxy.ts`
  redirects unprefixed paths to the best match for `Accept-Language` (quality values respected,
  `Vary: Accept-Language`). Unsupported locales return 404 (`dynamicParams = false`).
- **Dictionaries.** Loaded per locale on the server (`getDictionary`), so only the active language is
  shipped. Client Components read them through `I18nProvider` / `useI18n()`. Components contain no
  hard-coded user-facing strings. The one documented exception is `app/global-error.tsx`, the
  last-resort boundary that renders when the layout itself has failed.
- **Direction.** `<html lang dir>` is set from the locale. `getTextDirection()` already knows the
  right-to-left languages (Arabic, Hebrew, Persian, Urdu and others). Layout uses logical properties
  (`ms-*`, `start-*`), so right-to-left needs no separate styles.
- **Unicode.** UTF-8 throughout. PostgreSQL uses UTF-8 with ICU collation (`und`) for linguistically
  correct sorting.
- **Locale formatting.** `formatDateTime` and `formatNumber` use `Intl`. Times render in UTC with a zone
  label, so server and browser output match.
- **Text length.** Layouts use flexible widths, `text-balance` and wrapping rather than fixed widths.
  Assume translations can be 30–40% longer than English.
- **Localized metadata.** `buildBaseMetadata()` produces the localized title, description, canonical
  URL, `alternates.languages` (hreflang) and Open Graph locale.

## Adding a language (future)

1. Add the code to `locales` in `lib/i18n/config.ts`.
2. Add `dictionaries/<code>.json` matching the English shape (typed by `Dictionary`).
3. Register its loader in `lib/i18n/dictionaries.ts`.
4. Review right-to-left layout if applicable.

## Open decisions (later phases)

- Locale list, launch order and regional variants (`pt-BR` vs `pt-PT`).
- Content translation data model: per-field translations or per-document versions, translation
  status, and provenance of each translation.
- Language-specific search: PostgreSQL text-search configurations per language, `unaccent`, and
  handling for scripts without word boundaries (CJK).
- Whether some locale-dependent UI text should eventually come from a translation management system
  (only if it is free or self-hosted).
