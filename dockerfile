FROM node:20-alpine

WORKDIR /app

# Copy manifests first for better layer caching
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install all dependencies (root, server, client)
RUN npm install && \
    npm --prefix server install && \
    npm --prefix client install

# Copy the source
COPY . .

# Build the React client -> client/dist
RUN npm --prefix client run build

# Railway injects PORT at runtime; the server reads process.env.PORT
EXPOSE 4000

# Start the API, which also serves client/dist
CMD ["npm", "--prefix", "server", "start"]