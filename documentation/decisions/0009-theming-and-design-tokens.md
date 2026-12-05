# 0009 — Semantic CSS tokens with `light-dark()` theming

**Status:** Accepted (Phase 01). The token _values_ are provisional until Phase 03.

**Decision.** Design tokens are framework-agnostic CSS custom properties in `@originverse/ui`
(`tokens.css`), mapped to Tailwind v4 in `theme.css`. Tailwind's default palette is removed, so only
semantic colors (`bg-canvas`, `text-fg`, …) exist. Colors use `light-dark()`: the OS preference
applies by default, and `<html data-theme>` overrides it (persisted, applied before paint by an
inline script). Motion durations are tokens that drop to `0ms` under `prefers-reduced-motion`, and a
global rule neutralizes other animations.

**Consequences.** Phase 03 can replace the visual identity by changing token values without touching
components. Components must not use raw colors or `dark:` variants.
