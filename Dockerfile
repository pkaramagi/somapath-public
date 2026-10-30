# SomaPath: one container serves the API and the built frontend on PORT (default 3001).
# Build:  docker build -t somapath .
# Run:    docker run --rm -p 3001:3001 --env-file backend/.env somapath
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY scripts/check-native-lock.mjs scripts/
RUN npm run check:lock && npm ci --include=dev --include=optional
COPY . .
RUN npm run build -w frontend && npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001 STATIC_DIR=../frontend/dist TRUST_PROXY=true TSX_TSCONFIG_PATH=/app/backend/tsconfig.json
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/shared ./shared
COPY --from=build /app/backend ./backend
COPY --from=build /app/frontend/dist ./frontend/dist
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1
CMD ["node", "--use-system-ca", "--import", "tsx", "backend/src/server.ts"]
