FROM node:20-alpine

WORKDIR /app

# instala dependências primeiro (cache de layer)
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

# código + migration
COPY schema.sql ./
COPY src ./src

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", "src/index.js"]
