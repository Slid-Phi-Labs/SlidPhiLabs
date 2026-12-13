FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY mcp-shim.js ./
# M11: never run as root (the shim only reads its own files).
RUN chown -R node:node /app
USER node
CMD ["node", "mcp-shim.js"]
