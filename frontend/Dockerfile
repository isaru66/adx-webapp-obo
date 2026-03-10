# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

ARG REACT_APP_CLIENT_ID
ARG REACT_APP_TENANT_ID
ARG REACT_APP_BACKEND_CLIENT_ID
ARG REACT_APP_API_URL

ENV REACT_APP_CLIENT_ID=$REACT_APP_CLIENT_ID
ENV REACT_APP_TENANT_ID=$REACT_APP_TENANT_ID
ENV REACT_APP_BACKEND_CLIENT_ID=$REACT_APP_BACKEND_CLIENT_ID
ENV REACT_APP_API_URL=$REACT_APP_API_URL

COPY package*.json ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine

COPY --from=builder /app/build /usr/share/nginx/html

# Support React Router (SPA fallback)
RUN printf 'server {\n\
    listen 3000;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
    location / {\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
