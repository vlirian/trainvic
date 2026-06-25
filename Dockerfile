# Imagen para desplegar en hosts con servidor Node + disco persistente
# (Railway, Render, Fly.io, VPS). better-sqlite3 se compila aquí para Linux.

FROM node:20-slim AS builder
WORKDIR /app
# Dependencias de compilación por si better-sqlite3 no tiene binario precompilado.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
RUN npm prune --omit=dev

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# Volumen persistente para la base de datos SQLite.
ENV TRAINVIC_DATA_DIR=/data
RUN mkdir -p /data
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
EXPOSE 3000
CMD ["npm", "run", "start"]
