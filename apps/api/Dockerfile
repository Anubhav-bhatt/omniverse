# syntax=docker/dockerfile:1
# Originverse API image. Build from the repository root:
#   docker build -f apps/api/Dockerfile --target runtime -t originverse-api .

ARG NODE_VERSION=24
ARG PNPM_VERSION=11.24.0

FROM node:${NODE_VERSION}-alpine AS base
ARG PNPM_VERSION
ENV CI=true
RUN npm install --global "pnpm@${PNPM_VERSION}" && apk add --no-cache openssl
WORKDIR /repo

# ── Build: install the API and its workspace dependencies, compile everything ──
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --offline --frozen-lockfile --filter "@originverse/api..."
RUN pnpm --filter "@originverse/api..." run build
# Self-contained production bundle: compiled code + production dependencies only.
RUN pnpm --filter @originverse/api deploy --prod --legacy --ignore-scripts /prod/api

# ── Migrator: one-shot job that applies Prisma migrations (has the Prisma CLI) ──
FROM build AS migrator
WORKDIR /repo/apps/api
USER node
# Invoke the Prisma CLI directly: no package-manager checks at runtime.
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

# ── Runtime: minimal, non-root ──
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /prod/api ./
USER node
EXPOSE 4000
CMD ["node", "--enable-source-maps", "dist/server.js"]
