# apps/hrms — HRMS module (attendance, leaves, payroll, salary slips), served at /hrms-app.
# Built from the repo root so pnpm installs it from the workspace lockfile:
#   docker build -f apps/hrms/docker/Dockerfile .
FROM node:24.15.0-alpine3.22 AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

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

RUN pnpm install --frozen-lockfile --filter @pmc/hrms

COPY apps/hrms apps/hrms

ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm --filter @pmc/hrms run build

#------------------#
FROM base AS release

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# The standalone tree keeps the monorepo layout, so the entrypoint is apps/hrms/server.js.
COPY --from=build /app/apps/hrms/.next/standalone ./
COPY --from=build /app/apps/hrms/.next/static ./apps/hrms/.next/static
COPY --from=build /app/apps/hrms/public ./apps/hrms/public
# Salary-slip PDFs embed these fonts
COPY --from=build /app/apps/hrms/assets ./apps/hrms/assets

ENV PORT=3000
ENV HOSTNAME=0.0.0.0

EXPOSE 3000

CMD ["node", "apps/hrms/server.js"]
