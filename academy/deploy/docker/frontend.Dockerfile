# SENTINEL Academy frontend image.
#
# A thin overlay on the pinned production frontend base (build 2e59b5f-13): only the
# static React build (which contains the Academy pages) is replaced. The base image
# already carries the hardened nginx config that terminates TLS on 8443 and proxies
# /api to sentinel-backend:3001, so nothing else changes.
#
# Build context: the dir assembled by install-academy.sh (contains frontend/build).
ARG BASE=project-sentinel-frontend:2e59b5f-13
FROM ${BASE}
COPY frontend/build /usr/share/nginx/html
# Base image already sets the nginx config, EXPOSE 8443 and the entrypoint.
