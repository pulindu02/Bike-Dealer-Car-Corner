# Build from the server folder:   docker build -f deploy/docker/Dockerfile -t bdcc .
FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node . .
RUN rm -rf data config.env && mkdir -p data && chown node:node data
USER node
ENV HOST=0.0.0.0 PORT=8080 DATA_DIR=/app/data NODE_ENV=production
EXPOSE 8080
VOLUME ["/app/data"]
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "server.js"]
