# Gateway at home

Runs next to the nodes, on any machine on the same LAN (a Raspberry Pi, a NAS, a laptop): a plain MQTT broker the nodes publish to, and Node-RED, which validates their telemetry and forwards it to the production broker over TLS.

```
ESP32 nodes ──1883 (LAN)──> mosquitto (here) ──> Node-RED ──mqtts 8883──> clinio.cz ──> API ──> web
```

The flow, settings and contract are the same files as the dev stack (`infra/nodered/`), mounted read-only; only the environment differs.

## Setup

Needs Docker, `curl` and `jq`. From the repo root on the gateway machine:

```bash
cp infra/gateway/.env.example infra/gateway/.env
# set NODE_MQTT_PASSWORD and GATEWAY_LOCAL_PASSWORD in infra/gateway/.env

# In the web app: Gateways -> Pair a gateway, then within 10 minutes:
sh infra/gateway/pair.sh ABCD-2345 https://clinio.cz infra/gateway/.env

docker compose --env-file infra/gateway/.env -f infra/gateway/docker-compose.yml up -d
```

`pair.sh` writes `GATEWAY_ID`, `CLOUD_MQTT_URL` and the cloud credentials into the env file. The password is shown once by the API, so that file is its only copy. Lost it: delete the gateway in the web app and pair again.

Flash each node with this machine's LAN address as `MQTT_HOST` and `NODE_MQTT_USER` / `NODE_MQTT_PASSWORD` as `MQTT_USERNAME` / `MQTT_PASSWORD` (see `firmware/README.md`). Nodes may only publish to `planters/#` on the local broker; Node-RED's local user may only read it.

## Checking it

```bash
docker compose --env-file infra/gateway/.env -f infra/gateway/docker-compose.yml logs -f nodered
```

A healthy start logs `[mqtt-broker:Local broker] Connected` and `[mqtt-broker:Cloud broker] Connected ...@mqtts://clinio.cz:8883`, and the gateway shows as Online in the web app. Each forwarded message is logged as `forwarded`, a rejected one as `rejected` with the reason. New readings appear in the web app within a second.

A cloud connection refused as `not authorised` means the gateway was deleted or the credentials are wrong: pair again.
