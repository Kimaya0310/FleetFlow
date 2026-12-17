FROM node:20-alpine AS build
WORKDIR /app

COPY backend/package*.json ./
RUN npm ci

COPY backend/prisma ./prisma
RUN npm run prisma:generate

COPY backend/src ./src

FROM build AS migrate
USER node
CMD ["npm", "run", "prisma:migrate:deploy"]

FROM build AS runtime
RUN npm prune --omit=dev
USER node

ENV NODE_ENV=production
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://localhost:${PORT:-5000}/health" || exit 1

CMD ["node", "src/server.js"]
