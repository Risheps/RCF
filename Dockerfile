FROM node:20-alpine AS build-client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

FROM node:20-alpine AS build-server
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --production
COPY server/ ./

FROM node:20-alpine
WORKDIR /app
COPY --from=build-server /app/server /app/server
COPY --from=build-client /app/client/dist /app/client/dist
WORKDIR /app/server
ENV NODE_ENV=production
ENV PORT=5001
EXPOSE 5001
CMD ["node", "index.js"]
