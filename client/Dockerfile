# Build Stage
FROM node:22-alpine as build

WORKDIR /app

# Install Dependencies
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build

# Production Stage - Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# Add custom Nginx config to proxy the backend connections
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
