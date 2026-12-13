FROM rust:1-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends git cmake gcc g++ make pkg-config \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
# Keeper is CuNIverse. The store calls check / bank / ingest / audit / emit,
# which that tree already has. The nine CLI names live in the same keeper.
ARG CUNI_REPO=https://github.com/ceedot-rock/CuNIverse.git
# M11: pin to a verified commit, not a moving branch. Commit
# 96c340319ec22ccb457a721780089fbea8ab8e67 was the HEAD of
# chore/dependabot-codeowners when verified via git ls-remote, Dec 12, 2026.
ARG CUNI_REF=96c340319ec22ccb457a721780089fbea8ab8e67
RUN git clone "$CUNI_REPO" /src/cuni \
    && cd /src/cuni && git checkout "$CUNI_REF" \
    && cargo build --release --bin cuni

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates python3 golang-go nodejs gcc g++ rustc sqlite3 default-jdk-headless \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /src/cuni/target/release/cuni /usr/local/bin/cuni
# M11: never run as root. The store compiles user code in this image by
# design (toolchains stay), but the server itself runs unprivileged:
# it writes only to /tmp (deposits, compiler scratch dirs) and reads
# /app. Create the user in the runtime stage and own the tree.
RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && mkdir -p /app && chown -R appuser:appuser /app
WORKDIR /app
COPY --chown=appuser:appuser .well-known ./.well-known
COPY --chown=appuser:appuser mcp ./mcp
COPY --chown=appuser:appuser eval ./eval
COPY --chown=appuser:appuser receipt.schema.json README.md server.py ./
USER appuser
ENV CUNI_BIN=/usr/local/bin/cuni \
    PCCX_BIN=/usr/local/bin/pccx \
    HOST=0.0.0.0 \
    PORT=8788 \
    PIN_CHECK=v0.1.10 \
    PIN_BANK=cuni-bank-0.1.0 \
    PIN_PCCX=e72528b \
    PIN_CALLS=0.10.0 \
    PYTHONUNBUFFERED=1
EXPOSE 8788
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8788/healthz', timeout=3)" || exit 1
CMD ["python3", "server.py"]
