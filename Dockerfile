FROM node:22-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && corepack prepare pnpm@11.25.0 --activate
WORKDIR /app

FROM base AS build

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc tsconfig.json tsconfig.base.json app.config.ts ./
COPY frontend ./frontend
COPY backend ./backend
COPY lib ./lib

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @nxe/frontend build
RUN pnpm --filter @nxe/backend build

FROM base AS runtime

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/backend/node_modules ./backend/node_modules
COPY --from=build /app/lib ./lib
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/frontend/dist ./frontend/dist

EXPOSE 3000
CMD ["node", "--enable-source-maps", "backend/dist/index.mjs"]
