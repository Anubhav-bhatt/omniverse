# 0002 — Toolchain version policy

**Status:** Accepted (Phase 01)

**Context.** The brief requires stable, supported, mutually compatible versions. On 2026-12-06 the
newest releases conflicted:

- TypeScript 7.0 is outside the range supported by `typescript-eslint` and `eslint-config-next`
  (`<6.1.0`).
- The `prisma` CLI's `latest` tag pointed to `8.0.0-rc.40`, a release candidate, while
  `@prisma/client` was 7.10.1.
- ESLint 9 reached end of life on 2026-08-06. `eslint-config-next` 16.4 and later supports ESLint 10,
  but three bundled plugins have not widened their peer ranges.

**Decision.** TypeScript 6.0.x, Prisma 7.10.1 (CLI and client pinned to the same version), ESLint 10
with an explicit, documented `peerDependencyRules` exception, and Node.js 24 LTS. Versions are
declared once in the pnpm catalog. Security overrides are scoped and commented (for example, `effect`
for GHSA-7589-6fvf-x4pw).

**Consequences.** Upgrades are deliberate: revisit TypeScript 7 when `typescript-eslint` supports it,
remove the peer exception when the plugins declare ESLint 10, and remove the `effect` override when
Prisma ships a fixed pin.
