FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV HUSKY=0 NEXT_TELEMETRY_DISABLED=1
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY . .
RUN yarn build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Next's file tracing copies bcrypt.js but not the native binary it loads at
# run time, so copy the whole package and fail the build if it cannot load.
COPY --from=build --chown=node:node /app/node_modules/bcrypt ./node_modules/bcrypt
RUN node -e "require('bcrypt').hashSync('check', 4)"
USER node
EXPOSE 3000
CMD ["node", "server.js"]
