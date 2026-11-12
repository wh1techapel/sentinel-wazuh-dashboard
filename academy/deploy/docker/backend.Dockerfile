# SENTINEL Academy backend image.
#
# A thin overlay on the pinned production base (build 2e59b5f-13): the Academy-branch
# backend code is baked over the base so the permanent install depends on no worktree.
# The Academy backend adds no npm dependencies (it uses the built-in node:sqlite plus
# bcrypt / jsonwebtoken / express / helmet / cors / axios, all already in the base),
# so node_modules from the base is reused as-is and no `npm ci` (and no network) is needed.
#
# Build context: the dir assembled by install-academy.sh (contains backend/ and docker/).
ARG BASE=project-sentinel-backend:2e59b5f-13
FROM ${BASE}
USER root
# The same three paths the tested test-stack mounts read-only over the base image.
COPY backend/server.js /app/server.js
COPY backend/lib /app/lib
COPY backend/academy /app/academy
RUN chown -R root:root /app/server.js /app/lib /app/academy
# Base image already sets WORKDIR /app, EXPOSE 3001 and CMD ["node","server.js"].
USER node
