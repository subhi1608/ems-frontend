FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ARG VITE_AUTH_API_URL
ARG VITE_LEAVE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_AUTH_API_URL=$VITE_AUTH_API_URL
ENV VITE_LEAVE_API_URL=$VITE_LEAVE_API_URL
RUN npm run build

FROM node:20-alpine
COPY --from=builder /app/dist /dist
CMD ["sh", "-c", "cp -r /dist/. /usr/share/nginx/html && echo 'Frontend assets copied to volume'"]
