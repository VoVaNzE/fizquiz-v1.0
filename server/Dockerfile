FROM node:20-slim
WORKDIR /app
# build tools in case better-sqlite3 has no prebuilt binary
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_EXTRA_CA_CERTS=/app/certs/globalsign-gcc-r3-dv-2020.pem
CMD ["node", "index.js"]
