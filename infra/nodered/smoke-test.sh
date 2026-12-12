#!/bin/sh
# Starts the gateway's Node-RED image on this repo's flow, settings and
# contract, and fails unless it starts the flows without an error. Catches what
# the unit test of the flow (libs/shared/src/lib/gateway-flow.spec.ts) cannot:
# a flows.json or settings.js that Node-RED itself refuses, a contract file the
# settings cannot load, a node type the image does not have.
#
# Usage, from the repo root: sh infra/nodered/smoke-test.sh
# No broker is needed; the MQTT connections failing is expected here.
set -eu

image=$(sed -n 's/^ *image: \(nodered\/node-red:.*\)$/\1/p' infra/gateway/docker-compose.yml)
[ -n "$image" ] || { echo "no Node-RED image in infra/gateway/docker-compose.yml" >&2; exit 1; }
name="nodered-smoke-$$"
data="$(pwd)/infra/nodered/data"

cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "==> Starting $image"
docker run -d --name "$name" \
  -e GATEWAY_ID=00000000-0000-4000-8000-000000000000 \
  -e LOCAL_MQTT_HOST=127.0.0.1 -e LOCAL_MQTT_PORT=1883 \
  -e LOCAL_MQTT_CLIENT_ID=smoke-local \
  -e CLOUD_MQTT_URL=mqtts://127.0.0.1:8883 -e MQTT_CLIENT_ID=smoke-cloud \
  -e MQTT_GATEWAY_USER=smoke -e MQTT_GATEWAY_PASSWORD=smoke \
  -e GATEWAY_STATUS_TOPIC=gateways/00000000-0000-4000-8000-000000000000/status \
  -v "$data/flows.json:/data/flows.json:ro" \
  -v "$data/flows_cred.json:/data/flows_cred.json:ro" \
  -v "$data/settings.js:/data/settings.js:ro" \
  -v "$(pwd)/infra/nodered/contract:/contract:ro" \
  "$image" >/dev/null

for _ in $(seq 1 60); do
  logs=$(docker logs "$name" 2>&1)
  if printf '%s\n' "$logs" | grep -q '\[error\]'; then
    printf '%s\n' "$logs"
    echo "==> Node-RED logged an error" >&2
    exit 1
  fi
  if printf '%s\n' "$logs" | grep -q 'Started flows'; then
    # Give the nodes a moment to report a problem they find on start.
    sleep 3
    logs=$(docker logs "$name" 2>&1)
    if printf '%s\n' "$logs" | grep -q '\[error\]'; then
      printf '%s\n' "$logs"
      echo "==> Node-RED logged an error after starting the flows" >&2
      exit 1
    fi
    echo "==> Node-RED started the flows without errors"
    exit 0
  fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$name")" != true ]; then
    printf '%s\n' "$logs"
    echo "==> Node-RED exited" >&2
    exit 1
  fi
  sleep 1
done
docker logs "$name" 2>&1
echo "==> Node-RED did not start the flows within 60 seconds" >&2
exit 1
