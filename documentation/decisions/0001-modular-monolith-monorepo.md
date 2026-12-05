# 0001 — Modular monolith in a pnpm monorepo

**Status:** Accepted (Phase 01)

**Context.** The budget is limited and the team is small, and the domain (knowledge, learning,
community, governance) is still being designed. Microservices would add operational cost and
distributed-system failure modes before any scaling need exists.

**Decision.** One Express API with feature modules (`routes → controller → service → repository`),
one Next.js app, and shared packages for contracts, validation, UI and configuration, all in a single
pnpm workspace. Modules communicate only through their `index.ts` exports. ESLint enforces package
boundaries and the absence of import cycles.

**Consequences.** One deployable and one database keep cost and complexity low. A module can be
extracted later behind the same REST and Zod contracts. Discipline is required: cross-module access
must go through public module APIs, never another module's repository.
