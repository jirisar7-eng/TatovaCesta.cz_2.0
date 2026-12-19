# Dockerfile for tatovacesta_app_dev3 (dev3.tatovacesta.cz)
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY prisma ./prisma/
RUN npm install

# Copy source
COPY . .

# Generate Prisma Client and build frontend/server bundle
RUN npx prisma generate
RUN npm run build

# Production stage
FROM node:22-alpine AS runner
WORKDIR /app

# Install git, bash, and curl for webhook redeploy and healthcheck.
# Chromium + fonty pro Playwright E2E testy spouštěné z administrace
# (bez něj E2E v produkci vůbec nešlo spustit a QA hlásila PARTIAL).
RUN apk add --no-cache git bash curl chromium nss freetype harfbuzz ca-certificates ttf-freefont

ENV NODE_ENV=production
ENV PORT=3000
ENV PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium-browser
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/src ./src
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/release-metadata.json* ./
# Audit evidence for Audit Center (without these the registry is empty in prod)
COPY --from=builder /app/audits ./audits
COPY --from=builder /app/docs ./docs
COPY --from=builder /app/audit*.md ./
COPY --from=builder /app/AUDIT*.md ./
# E2E testy a jejich konfigurace (spouštěč v administraci, QA report)
COPY --from=builder /app/e2e ./e2e
COPY --from=builder /app/playwright.config.ts ./playwright.config.ts

RUN chmod -R a+rX /app/dist
EXPOSE 3000

CMD ["npx", "tsx", "server.ts"]
