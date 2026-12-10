FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY My_project/Multi-Game-WebApp-MERN/frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY My_project/Multi-Game-WebApp-MERN/frontend/ ./
RUN npm run build

FROM node:20-alpine
WORKDIR /app/backend
ENV NODE_ENV=production
ENV MONGOMS_DISABLE_POSTINSTALL=1
COPY My_project/Multi-Game-WebApp-MERN/backend/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY My_project/Multi-Game-WebApp-MERN/backend/ ./
COPY --from=frontend-build /app/frontend/dist /app/frontend/dist
RUN mkdir -p /app/backend/uploads/games /app/backend/uploads/avatars
EXPOSE 5000
CMD ["node", "server.js"]
