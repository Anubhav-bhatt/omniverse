# 0004 — Compiled contract packages, source-consumed UI package

**Status:** Accepted (Phase 01)

**Context.** `@originverse/types` and `@originverse/validation` run inside the production Node.js
API, which executes plain JavaScript. `@originverse/ui` (React and CSS) is used only by Next.js, which
already transpiles TypeScript.

**Decision.**

- `types` and `validation` compile with `tsc` to `dist/` (ESM, declarations and declaration maps).
  Root scripts build them first (`pnpm build:packages`), and `pnpm dev` runs them in watch mode.
- `ui` exports TypeScript and CSS source and is listed in `transpilePackages`.
- `configuration` holds plain config files (no build step).

**Consequences.** Production API images contain only JavaScript, with no TypeScript runtime loaders.
Editors jump to source through declaration maps. One extra build step happens before lint, typecheck
and tests; the root scripts automate it.
