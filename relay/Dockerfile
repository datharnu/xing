FROM ghcr.io/foundry-rs/foundry:v1.5.1 AS foundry
RUN cp "$(command -v cast)" /tmp/xing-cast

FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates util-linux && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=foundry /tmp/xing-cast /usr/local/bin/cast
COPY circuits/ circuits/
COPY relay/start.sh relay/telegram_alerts.py relay/
ENTRYPOINT ["/bin/sh", "relay/start.sh"]
