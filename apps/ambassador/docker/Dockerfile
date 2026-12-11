# apps/ambassador — Next.js + Payload ambassador portal, served at /ambassador-app.
# Built from the repo root (like apps/landing-page) so pnpm installs it from the
# workspace lockfile:
#   docker build -f apps/ambassador/docker/Dockerfile --build-arg NEXT_PUBLIC_APP_URL=https://mindsai.tech/ambassador-app .
FROM node:24.15.0-alpine3.22 AS base
# pnpm comes from the root package.json's "packageManager" field.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
# Prisma's query engine links against OpenSSL.
RUN apk add --no-cache openssl
WORKDIR /app
#------------------#
FROM base AS build
# Every workspace manifest, so --frozen-lockfile can check the lockfile against
# all of its importers; --filter then installs only this app's dependencies.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/config/package.json packages/config/package.json
COPY apps/academy/package.json apps/academy/package.json
COPY apps/landing-page/package.json apps/landing-page/package.json
COPY apps/portal/package.json apps/portal/package.json
COPY apps/server/package.json apps/server/package.json
COPY apps/ambassador/package.json apps/ambassador/package.json
COPY apps/hrms/package.json apps/hrms/package.json
# postinstall runs `prisma generate`, which needs the schema
COPY apps/ambassador/prisma apps/ambassador/prisma
RUN pnpm install --frozen-lockfile --filter @pmc/ambassador
COPY apps/ambassador apps/ambassador
# NEXT_PUBLIC_* values are inlined into the bundle at build time, so they come
# in as a build arg (docker-compose `build.args`), not runtime env.
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @pmc/ambassador run build
#------------------#
FROM base AS release
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# The standalone tree keeps the monorepo layout, so the entrypoint is
# apps/ambassador/server.js. Static assets and public/ are not part of it.
COPY --from=build /app/apps/ambassador/.next/standalone ./
COPY --from=build /app/apps/ambassador/.next/static ./apps/ambassador/.next/static
COPY --from=build /app/apps/ambassador/public ./apps/ambassador/public
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["node", "apps/ambassador/server.js"]
