FROM node:18-alpine

WORKDIR /app

# install dependencies first (layer caching)
COPY package*.json ./
RUN npm install

# copy source
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
