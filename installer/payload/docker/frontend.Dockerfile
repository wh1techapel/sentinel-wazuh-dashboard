# Project SENTINEL frontend — static React build served by unprivileged nginx (TLS + /api proxy).
ARG NODE_IMAGE=node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:1.30.5-alpine3.24@sha256:15c994d10d6d78658721c3bcafff14cb281fba2a4bdf9d5ba92c416a472516e3

FROM ${NODE_IMAGE} AS build
WORKDIR /src
COPY tools/project-sentinel/frontend/package.json tools/project-sentinel/frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tools/project-sentinel/frontend/ ./
# Empty API base => same-origin relative /api calls through nginx (HTTPS, no :3001 exposure).
# No source maps in production.
ENV REACT_APP_API_BASE="" \
    GENERATE_SOURCEMAP=false
RUN npm run build

FROM ${NGINX_IMAGE}
COPY --from=build /src/build /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
ENV NGINX_ENTRYPOINT_QUIET_LOGS=1
EXPOSE 8443
