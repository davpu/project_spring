#!/bin/sh
set -e

# Two local clients, both from the environment:
#   NODE_MQTT_USER     the ESP32 nodes (firmware config.h): may only publish planters/#
#   GATEWAY_LOCAL_USER Node-RED's local leg: may only read planters/#
: "${NODE_MQTT_USER:?set NODE_MQTT_USER in infra/gateway/.env}"
: "${NODE_MQTT_PASSWORD:?set NODE_MQTT_PASSWORD in infra/gateway/.env}"
: "${GATEWAY_LOCAL_USER:?set GATEWAY_LOCAL_USER in infra/gateway/.env}"
: "${GATEWAY_LOCAL_PASSWORD:?set GATEWAY_LOCAL_PASSWORD in infra/gateway/.env}"

DIR=/mosquitto/config-gen
mkdir -p "$DIR"
rm -f "$DIR/passwd"
touch "$DIR/passwd"
chmod 0700 "$DIR/passwd"
mosquitto_passwd -b "$DIR/passwd" "$NODE_MQTT_USER" "$NODE_MQTT_PASSWORD"
mosquitto_passwd -b "$DIR/passwd" "$GATEWAY_LOCAL_USER" "$GATEWAY_LOCAL_PASSWORD"

cat > "$DIR/acl" <<ACL
user $NODE_MQTT_USER
topic write planters/#

user $GATEWAY_LOCAL_USER
topic read planters/#
ACL

chown -R mosquitto:mosquitto "$DIR"
exec /docker-entrypoint.sh "$@"
