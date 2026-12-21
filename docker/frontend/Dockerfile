FROM node:24-bookworm-slim AS builder

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./

RUN npm ci

COPY frontend/ ./

ARG VITE_SITE_URL=""
ENV VITE_SITE_URL=${VITE_SITE_URL}

RUN npm run build:production

FROM nginxinc/nginx-unprivileged:stable-alpine

COPY docker/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
