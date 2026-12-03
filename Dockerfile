ARG FLAME_VERSION=2.4.0

FROM node:24-alpine AS frontend

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci --include=dev
COPY client/ ./
ARG FLAME_VERSION
ENV REACT_APP_VERSION=${FLAME_VERSION}
RUN npm run build

FROM node:24-alpine AS dependencies

WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:24-alpine AS runtime

# Refresh OS fixes when rebuilding, including when the base tag is cached.
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx \
        /usr/local/bin/yarn /usr/local/bin/yarnpkg

WORKDIR /app
ARG FLAME_VERSION
ENV NODE_ENV=production \
    VERSION=${FLAME_VERSION}

COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=frontend --chown=node:node /app/client/build ./public
COPY --chown=node:node package.json server.js api.js Socket.js Sockets.js ./
COPY --chown=node:node controllers ./controllers
COPY --chown=node:node routes ./routes
COPY --chown=node:node models ./models
COPY --chown=node:node middleware ./middleware
COPY --chown=node:node utils ./utils
COPY --chown=node:node db ./db

RUN mkdir -p data && chown node:node data
USER node
EXPOSE 5005
CMD ["node", "server.js"]
