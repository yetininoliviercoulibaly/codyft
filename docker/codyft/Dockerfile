# Codyft Runner — Multi-Stage Dockerfile
# Builds the TypeScript runner into a minimal production image.
# Multi-arch: amd64 + arm64 via --platform=$BUILDPLATFORM on build stages.

# Stage 1: Install production dependencies (on builder platform for speed)
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: Build TypeScript (on builder platform)
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# Stage 3: Runtime (target platform)
FROM node:24-bookworm-slim AS runtime

LABEL maintainer="Yetinin"
LABEL version="0.1.0"
LABEL description="Codyft autonomous coding orchestration runner"

RUN apt-get update \
    && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json SKILL.md codyft.config.yml ./

USER node

CMD ["node", "dist/index.js"]
