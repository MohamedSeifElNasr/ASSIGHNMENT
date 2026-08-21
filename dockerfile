FROM node:20-alpine

WORKDIR /app

# Railway injects NPM_CONFIG_PRODUCTION=true by default, which would skip
# devDependencies (vite). We NEED dev deps at build time to compile the client.
ENV NPM_CONFIG_PRODUCTION=false

# Copy manifests first for better layer caching
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# --include=dev overrides any inherited "production" config
RUN npm install --include=dev && \
    npm --prefix server install --include=dev && \
    npm --prefix client install --include=dev

# Copy the source
COPY . .

# Build the React client -> client/dist
RUN npm --prefix client run build

# Railway injects PORT at runtime; the server reads process.env.PORT
EXPOSE 4000

# Start the API, which also serves client/dist.
# (Server runtime deps — express, neo4j-driver, cors, dotenv — are normal
#  dependencies, so they're installed regardless of production mode.)
CMD ["npm", "--prefix", "server", "start"]