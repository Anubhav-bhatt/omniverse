# 0007 — Locale-prefixed routing; UI and content translations kept apart

**Status:** Accepted (Phase 01)

**Decision.** All pages live under `/{locale}`. A Next.js 16 `proxy.ts` negotiates `Accept-Language`
for unprefixed URLs. Interface strings come from per-locale JSON dictionaries loaded on the server.
Knowledge-content translations will be database-backed and are designed separately. `lang` and `dir`
come from the locale, and styling uses logical properties. A catch-all route under `[locale]` makes
unmatched paths render the localized not-found page with a real HTTP 404. The route-level
`loading.tsx` was removed because streaming would otherwise turn 404s into 200s. Loading states use
explicit `<Suspense>` boundaries instead.

**Consequences.** URLs are shareable and indexable per language. Adding a UI language takes no
architectural change (see `documentation/multilingual.md`).
