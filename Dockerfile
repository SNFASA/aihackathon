# Dependencies shared by development and production targets.
FROM node:22-alpine AS deps
WORKDIR /app

RUN npm install --global pnpm@12.11.2

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# Local development image used by compose.yaml.
FROM deps AS dev
COPY . .
ENV NODE_ENV=development
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["sh", "-c", "pnpm db:generate && pnpm db:deploy && pnpm dev --hostname 0.0.0.0"]

# Production build.
FROM node:22-alpine AS build
WORKDIR /app

RUN npm install --global pnpm@12.11.2

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm db:generate && pnpm run build

# Production runtime.
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]

