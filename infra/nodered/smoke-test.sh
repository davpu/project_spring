#!/bin/sh
# Starts the gateway's Node-RED image on this repo's flow, settings and
# contract, and fails unless it starts the flows without an error. Catches what
# the unit test of the flow (libs/shared/src/lib/gateway-flow.spec.ts) cannot:
# a flows.json or settings.js that Node-RED itself refuses, a contract file the
# settings cannot load, a node type the image does not have.
#
# A flows.json Node-RED cannot parse (it then runs an empty flow) is caught by
# comparing what it runs with the file.
#
# Usage, from the repo root: sh infra/nodered/smoke-test.sh
# No broker is needed; the MQTT connections failing is expected here.
set -eu

image=$(sed -n 's/^ *image: \(nodered\/node-red:.*\)$/\1/p' infra/gateway/docker-compose.yml)
[ -n "$image" ] || { echo "no Node-RED image in infra/gateway/docker-compose.yml" >&2; exit 1; }
name="nodered-smoke-$$"
data="$(pwd)/infra/nodered/data"

# Run inside the container: the ids Node-RED is running (admin API) must be
# exactly the ids in /data/flows.json, which must parse and not be empty.
check_running='
const want = JSON.parse(require("fs").readFileSync("/data/flows.json", "utf8"))
  .map((n) => n.id).sort();
if (want.length === 0) { console.error("flows.json has no nodes"); process.exit(1); }
fetch("http://127.0.0.1:1880/flows", { headers: { "Node-RED-API-Version": "v1" } })
  .then((r) => { if (!r.ok) throw new Error("GET /flows: " + r.status); return r.json(); })
  .then((flows) => {
    const got = flows.map((n) => n.id).sort();
    if (JSON.stringify(got) !== JSON.stringify(want)) {
      console.error("running " + got.length + " of " + want.length + " nodes");
      process.exit(1);
    }
    console.log("running all " + got.length + " nodes of flows.json");
  })
  .catch((e) => { console.error(String(e)); process.exit(1); });
'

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
    # Node-RED only warns about a flows.json it cannot parse and then runs an
    # empty flow, so also check that it runs every node of the committed file.
    if ! docker exec "$name" node -e "$check_running"; then
      printf '%s\n' "$logs"
      echo "==> Node-RED is not running the committed flow" >&2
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
