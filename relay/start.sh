#!/bin/sh
set -eu
umask 077

case "${XING_RELAY_MODE:-read-only}" in
    telegram-preview|telegram-send)
        if ! mountpoint -q /var/data; then
            echo "The notification worker requires the persistent disk mounted at /var/data." >&2
            exit 1
        fi
        set -- --origin "${XING_PUBLIC_ORIGIN:?Set the public Xing origin}" \
            --from-block "${XING_TELEGRAM_FROM_BLOCK:?Set the first X Layer block to scan}" \
            --state /var/data/xing/telegram.sqlite3 --watch
        if [ -n "${XING_TELEGRAM_HEALTH_PORT:-}" ]; then
            set -- "$@" --health-port "$XING_TELEGRAM_HEALTH_PORT"
        fi
        if [ "$XING_RELAY_MODE" = telegram-send ]; then
            set -- "$@" --send
        fi
        exec python3 -B relay/telegram_alerts.py "$@"
        ;;
esac

set -- --herald 0x240dE4C112A23E206C41a2b805F12D9AE4B85599 \
    --crier 0x295E4685ca82a320C493BD06e0A3457Dc4859f98 --start-id 2 --watch

case "${XING_RELAY_MODE:-read-only}" in
    read-only)
        exec python3 -B circuits/watch_alerts.py "$@" --estimate-gas
        ;;
    broadcast)
        if ! mountpoint -q /var/data; then
            echo "Broadcast requires the persistent disk mounted at /var/data." >&2
            exit 1
        fi
        export XING_RELAY_STATE_DIR=/var/data/xing
        export HOME="$(mktemp -d)"
        mkdir -p "$HOME/.foundry/keystores"
        if [ -n "${RAILWAY_ENVIRONMENT_ID:-}" ]; then
            : "${XING_CRIER_KEYSTORE_JSON:?Set the encrypted crier keystore in Railway Variables}"
            : "${XING_CRIER_PASSWORD:?Set the crier keystore password in Railway Variables}"
            printf '%s\n' "$XING_CRIER_KEYSTORE_JSON" > "$HOME/.foundry/keystores/xing-crier"
            printf '%s\n' "$XING_CRIER_PASSWORD" > "$HOME/keystore-password"
            unset XING_CRIER_KEYSTORE_JSON XING_CRIER_PASSWORD
        else
            cp /etc/secrets/xing-crier "$HOME/.foundry/keystores/xing-crier"
            cp /etc/secrets/xing-crier-password "$HOME/keystore-password"
        fi
        exec python3 -B circuits/watch_alerts.py "$@" --broadcast \
            --keystore xing-crier --password-file "$HOME/keystore-password"
        ;;
    *)
        echo "Invalid XING_RELAY_MODE." >&2
        exit 1
        ;;
esac
