FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY bot ./bot
USER node
ENV NODE_ENV=production
CMD ["node", "bot/index.mjs"]
