# Project SENTINEL backend — production image (Node/Express 5).
# Build context: /opt/project-sentinel/build (prepared by scripts/build.sh from the pinned commit + patches).
ARG NODE_IMAGE=node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY tools/project-sentinel/backend/package.json ./package.json
# Repo ships no backend lockfile; this one was generated once for reproducible `npm ci`.
COPY lockfiles/backend-package-lock.json ./package-lock.json
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

FROM ${NODE_IMAGE}
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY tools/project-sentinel/backend/ ./
COPY docker/backend-healthcheck.js ./docker-healthcheck.js
# Code stays root-owned (read-only for the app user); only .cache (GeoIP, a volume) is writable.
# known-locations.json is looked up next to the code, so point it at the read-only /config mount.
RUN rm -f .env known-locations.json \
 && mkdir -p .cache && chown node:node .cache \
 && ln -s /config/known-locations.json known-locations.json
USER node
EXPOSE 3001
CMD ["node", "server.js"]
