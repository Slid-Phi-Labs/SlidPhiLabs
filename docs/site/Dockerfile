# lb is built on Debian 13 (glibc 2.39+). bookworm (2.36) cannot run it.
FROM node:26-trixie-slim
WORKDIR /app
# Engines ship via release URLs (docs/site/bin/ stays out of git); a 404 fails the build.
COPY package.json ./
COPY . .
ADD --checksum=sha256:9e16d672b735b9c720cb2f2f65e6dceffb1a9afa36d762367af96dac4da16db0 https://github.com/ceedot-rock/pulsar-best/releases/download/v2.5.0/pulsar-2.5.0-x86_64-linux /app/bin/pulsar
ADD --checksum=sha256:80e9cfd8163baae7bee46ded18d094b52b1d54051045b88ed42aedacb6e0225c https://github.com/ceedot-rock/lbr1/releases/download/v1.0.1/lb-1.0.1-x86_64-linux /app/bin/lb
RUN chmod +x /app/bin/pulsar /app/bin/lb \
 && yes '<bill>smoke test</bill>' | head -4000 > /tmp/t \
 && /app/bin/pulsar encode /tmp/t -o /tmp/t.pulsar && /app/bin/pulsar decode /tmp/t.pulsar -o /tmp/t.out && cmp /tmp/t /tmp/t.out \
 && /app/bin/lb encode /tmp/t /tmp/t.lb && /app/bin/lb decode /tmp/t.lb /tmp/t.lb.out && cmp /tmp/t /tmp/t.lb.out
# M11: never run as root. The node:26 image ships a `node` user; /app
# is chowned so it can read its own tree. Runtime writes go to /tmp and
# to AUTH_DIR (Fly volume) — the volume must be owned by node too; see
# the fix log (owner step) before this image serves the Fly deploy.
RUN chown -R node:node /app
USER node
ENV LB_BIN=/app/bin/lb
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
ENV PULSAR_BIN=/app/bin/pulsar
EXPOSE 8080
CMD ["node", "server.mjs"]
