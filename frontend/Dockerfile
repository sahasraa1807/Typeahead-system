FROM node:18-alpine

WORKDIR /app

# install dependencies first (layer caching)
COPY package*.json ./
RUN npm install

# copy source
COPY . .

EXPOSE 5173

# --host exposes Vite dev server to all interfaces inside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
