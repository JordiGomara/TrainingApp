# Entorn de desenvolupament (quasar dev)
FROM node:22

WORKDIR /app

COPY package*.json ./
RUN npm ci

EXPOSE 9000

CMD ["npm", "run", "dev"]
