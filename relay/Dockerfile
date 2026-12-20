FROM node:22-alpine

RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package.json ./
COPY controller.js ./
USER node
EXPOSE 8080
CMD ["npm", "start"]
