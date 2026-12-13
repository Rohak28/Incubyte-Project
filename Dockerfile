FROM node:24-alpine AS builder
WORKDIR /app

COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/
RUN npm --prefix backend ci && npm --prefix frontend ci

COPY backend ./backend
COPY frontend ./frontend
RUN npm --prefix frontend run build && npm --prefix backend run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000
ENV DB_PATH=/app/data/database.sqlite

COPY --from=builder /app/backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/frontend/dist ./frontend/dist

RUN mkdir -p /app/data
EXPOSE 5000

CMD ["node", "backend/dist/server.js"]
