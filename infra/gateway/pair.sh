#!/bin/sh
# Redeems a pairing code from the web app and writes the gateway's identity and
# cloud broker credentials into an env file.
#
#   sh infra/gateway/pair.sh ABCD-2345 https://clinio.cz infra/gateway/.env
#
# The password is returned once and never stored by the API, so the env file is
# the only copy. Needs curl and jq.
set -eu

CODE=${1:?usage: pair.sh <PAIRING-CODE> <API base URL> <env file>}
BASE=${2:?usage: pair.sh <PAIRING-CODE> <API base URL> <env file>}
ENV_FILE=${3:?usage: pair.sh <PAIRING-CODE> <API base URL> <env file>}

command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }
[ -f "$ENV_FILE" ] || { echo "$ENV_FILE does not exist; copy the .env.example next to it first" >&2; exit 1; }

BODY=$(jq -n --arg code "$CODE" '{code: $code}')
RESPONSE=$(curl -sS --fail-with-body -X POST "${BASE%/}/api/pair" \
  -H 'Content-Type: application/json' -d "$BODY") || {
  echo "Pairing failed: $RESPONSE" >&2
  exit 1
}

GATEWAY_ID=$(printf '%s' "$RESPONSE" | jq -er .gatewayId)
URL=$(printf '%s' "$RESPONSE" | jq -er .mqtt.url)
USER_NAME=$(printf '%s' "$RESPONSE" | jq -er .mqtt.username)
PASSWORD=$(printf '%s' "$RESPONSE" | jq -er .mqtt.password)

# Replace each key if present, append it otherwise. The values are a UUID, a
# URL and a generated password, none of which contain a newline.
set_var() {
  tmp="$ENV_FILE.tmp"
  grep -v "^$1=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$1" "$2" >> "$tmp"
  mv "$tmp" "$ENV_FILE"
}
umask 077
set_var GATEWAY_ID "$GATEWAY_ID"
set_var CLOUD_MQTT_URL "$URL"
set_var MQTT_GATEWAY_USER "$USER_NAME"
set_var MQTT_GATEWAY_PASSWORD "$PASSWORD"
chmod 600 "$ENV_FILE"

echo "Paired as $GATEWAY_ID, broker $URL. Credentials written to $ENV_FILE."
case "$URL" in
  mqtts://*) ;;
  *) echo "Warning: $URL is not TLS. Fine for the local dev stack only." >&2 ;;
esac
