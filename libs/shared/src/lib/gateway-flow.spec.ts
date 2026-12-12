import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { Ajv } from 'ajv';
import { describe, expect, it, vi } from 'vitest';

import { TelemetryPayloadSchema } from './metrics.js';

/**
 * The gateway's Node-RED flow (infra/nodered/data/flows.json), checked without
 * Node-RED: its wiring is read from the file, its function nodes run as they
 * are written there, and the `json` node's schema check is done the way
 * Node-RED 4.0 does it (ajv 8.17.1, `allErrors`, draft-06 meta schema; see
 * @node-red/nodes core/parsers/70-JSON.js). CI also starts the real Node-RED
 * image on this flow, which catches what this cannot: a flow or settings file
 * Node-RED itself refuses to load.
 */

const repoRoot = join(import.meta.dirname, '..', '..', '..', '..');
const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(join(repoRoot, relativePath), 'utf8')) as T;

type FlowNode = {
  id: string;
  type: string;
  name?: string;
  func?: string;
  wires?: string[][];
  scope?: string[] | null;
  broker?: string;
  tls?: string;
  [key: string]: unknown;
};

const flow = readJson<FlowNode[]>('infra/nodered/data/flows.json');
const contract = readJson<{
  sensorKeyPattern: string;
  node: { telemetryFilter: string };
  cloud: { telemetryTopic: string; statusTopic: string };
}>('infra/nodered/contract/contract.json');
const schema = readJson<object>('infra/nodered/contract/telemetry.schema.json');

const byId = new Map(flow.map((n) => [n.id, n]));
const node = (id: string): FlowNode => {
  const found = byId.get(id);
  if (!found) throw new Error(`flow has no node ${id}`);
  return found;
};
/** The nodes wired to one output of a node. */
const next = (n: FlowNode, output = 0): FlowNode[] =>
  (n.wires?.[output] ?? []).map(node);
const only = (nodes: FlowNode[], type: string): FlowNode => {
  const matching = nodes.filter((n) => n.type === type);
  expect(matching, `expected exactly one ${type}`).toHaveLength(1);
  return matching[0];
};

// ---- the path a reading takes ----------------------------------------------

const telemetryIn = only(
  flow.filter((n) => n.type === 'mqtt in'),
  'mqtt in',
);
const parseFn = only(next(telemetryIn), 'function');
const validate = only(next(parseFn, 0), 'json');
const routeFn = only(next(validate), 'function');
const cloudOut = only(next(routeFn), 'mqtt out');

// ---- a small stand-in for the Node-RED runtime -----------------------------

const nodeRedRequire = createRequire(import.meta.url);
const ajv = new Ajv({ allErrors: true });
ajv.addMetaSchema(nodeRedRequire('ajv/lib/refs/json-schema-draft-06.json'));

/**
 * The `json` node with a `msg.schema`: it validates against whatever schema the
 * message carries, and without one it only parses. So the check below runs on
 * `msg.schema` as the parse function set it, never on a schema of the test's
 * own: a flow that stopped handing the schema over must fail here.
 */
function jsonNode(msg: Msg): { body: unknown } | { error: string } {
  let body: unknown;
  try {
    body = JSON.parse(String(msg.payload));
  } catch {
    return { error: 'invalid JSON' };
  }
  if (msg['schema'] === undefined) return { body };
  const check = ajv.compile(msg['schema'] as object);
  return check(body) ? { body } : { error: ajv.errorsText(check.errors) };
}

type Msg = Record<string, unknown> & { topic: string; payload: unknown };

function runFunction(
  fn: FlowNode,
  msg: Msg,
  env: Record<string, string>,
): { outputs: (Msg | null)[]; errors: string[] } {
  const errors: string[] = [];
  const globals: Record<string, unknown> = {
    contract,
    telemetrySchema: schema,
  };
  const body = new Function('msg', 'global', 'env', 'node', fn.func ?? '');
  const result: unknown = body(
    msg,
    { get: (key: string) => globals[key] },
    { get: (key: string) => env[key] },
    { error: (text: string) => errors.push(text), warn: vi.fn() },
  );
  const outputs = Array.isArray(result) ? result : [result];
  return { outputs: outputs as (Msg | null)[], errors };
}

type Outcome =
  { forwarded: { topic: string; payload: unknown } } | { rejected: string };

/** What the flow does with one message the local broker delivers. */
function deliver(
  topic: string,
  payload: string,
  env: Record<string, string> = { GATEWAY_ID: 'gw-1' },
): Outcome | { dropped: string[] } {
  const parsed = runFunction(parseFn, { topic, payload }, env);
  const [toValidate, badTopic] = parsed.outputs;
  if (badTopic) return { rejected: String(badTopic['reason']) };
  if (!toValidate) return { dropped: parsed.errors };

  const parsedBody = jsonNode(toValidate);
  if ('error' in parsedBody) return { rejected: parsedBody.error };
  const routed = runFunction(
    routeFn,
    { ...toValidate, payload: parsedBody.body },
    env,
  );
  const [out] = routed.outputs;
  if (!out) return { dropped: routed.errors };
  return { forwarded: { topic: out.topic, payload: out.payload } };
}

// ---- tests -------------------------------------------------------------------

describe('gateway flow wiring', () => {
  it('only wires to nodes that exist', () => {
    for (const n of flow) {
      for (const output of n.wires ?? []) {
        for (const target of output) {
          expect(byId.has(target), `${n.id} wires to missing ${target}`).toBe(
            true,
          );
        }
      }
      for (const id of n.scope ?? []) {
        expect(byId.has(id), `${n.id} catches missing ${id}`).toBe(true);
      }
      // On an `mqtt-broker` node `broker` is the host, not a reference.
      const refs = n.type === 'mqtt-broker' ? [n.tls] : [n.broker, n.tls];
      for (const ref of refs) {
        if (ref)
          expect(byId.has(ref), `${n.id} refers to missing ${ref}`).toBe(true);
      }
    }
  });

  it('reads the node topic from the local broker with QoS 1', () => {
    expect(telemetryIn['topic']).toBe(contract.node.telemetryFilter);
    expect(telemetryIn['qos']).toBe('1');
    expect(node(telemetryIn.broker ?? '')['usetls']).toBe(false);
  });

  it('validates against the schema handed over in msg.schema', () => {
    expect(validate['property']).toBe('payload');
    expect(validate['action']).toBe('obj');
  });

  it('sends upstream with QoS 1 over a TLS connection', () => {
    expect(cloudOut['qos']).toBe('1');
    const cloud = node(cloudOut.broker ?? '');
    expect(cloud['usetls']).toBe(true);
    expect(cloud['broker']).toBe('${CLOUD_MQTT_URL}');
  });

  it('verifies the server certificate on every TLS connection', () => {
    // TLS without verification accepts any certificate, so anyone between the
    // gateway and the server could read and forge its traffic.
    const tlsBrokers = flow.filter(
      (n) => n.type === 'mqtt-broker' && n['usetls'] === true,
    );
    expect(tlsBrokers.length).toBeGreaterThan(0);
    for (const broker of tlsBrokers) {
      expect(
        broker.tls,
        `${broker.id} uses TLS without a tls-config`,
      ).toBeTruthy();
      const tls = node(broker.tls ?? '');
      expect(tls.type).toBe('tls-config');
      expect(tls['verifyservercert'], `${tls.id} must verify the server`).toBe(
        true,
      );
    }
    for (const tls of flow.filter((n) => n.type === 'tls-config')) {
      expect(tls['verifyservercert'], `${tls.id} must verify the server`).toBe(
        true,
      );
    }
  });

  it('announces online and leaves offline as a retained last will', () => {
    const cloud = node(cloudOut.broker ?? '');
    for (const [prefix, payload] of [
      ['birth', 'online'],
      ['close', 'offline'],
      ['will', 'offline'],
    ]) {
      expect(cloud[`${prefix}Topic`]).toBe('${GATEWAY_STATUS_TOPIC}');
      expect(cloud[`${prefix}Payload`]).toBe(payload);
      expect(cloud[`${prefix}Retain`]).toBe('true');
      expect(cloud[`${prefix}Qos`]).toBe('1');
    }
  });

  it('catches the schema check, so a rejected body is reported', () => {
    const catches = flow.filter(
      (n) => n.type === 'catch' && n.scope?.includes(validate.id),
    );
    expect(catches).toHaveLength(1);
  });
});

describe('gateway flow behaviour', () => {
  const body = '{"airTemperature":20.4,"airHumidity":30.3,"soilHumidity":42}';

  it('forwards a valid reading under the gateway, byte for byte', () => {
    expect(deliver('planters/node-a1b2c3/telemetry', body)).toEqual({
      forwarded: {
        topic: 'gateways/gw-1/planters/node-a1b2c3/telemetry',
        payload: body,
      },
    });
  });

  it('forwards a partial reading (a node leaves out a failed sensor)', () => {
    const airOnly = '{"airTemperature":20.4,"airHumidity":30.3}';
    expect(deliver('planters/node-a1b2c3/telemetry', airOnly)).toEqual({
      forwarded: expect.objectContaining({ payload: airOnly }),
    });
  });

  it.each(['0.3', '0.6', '1.2', '33.3', '99.9'])(
    'accepts the one-decimal value %s (no float multipleOf)',
    (value) => {
      expect(
        deliver('planters/node-a1b2c3/telemetry', `{"airHumidity":${value}}`),
      ).toHaveProperty('forwarded');
    },
  );

  it.each([
    ['a bad sensor key', 'planters/Node!/telemetry'],
    ['the wrong prefix', 'nodes/node-a1b2c3/telemetry'],
    ['an extra level', 'planters/a/b/telemetry'],
  ])('rejects %s in the topic', (_, topic) => {
    expect(deliver(topic, body)).toHaveProperty('rejected');
  });

  it.each([
    ['invalid JSON', '{"airTemperature":'],
    ['no measurement', '{}'],
    ['an unknown key', '{"airTemperature":20,"pressure":1000}'],
    ['soil above 100', '{"soilHumidity":150}'],
    ['fractional soil', '{"soilHumidity":42.5}'],
    ['a string value', '{"airTemperature":"20"}'],
  ])('rejects a body with %s', (_, payload) => {
    expect(deliver('planters/node-a1b2c3/telemetry', payload)).toHaveProperty(
      'rejected',
    );
  });

  it('forwards nothing before the gateway is paired', () => {
    expect(deliver('planters/node-a1b2c3/telemetry', body, {})).toEqual({
      dropped: [expect.stringContaining('GATEWAY_ID')],
    });
  });

  it.each([
    '{"airTemperature":-12.5}',
    '{"airHumidity":0}',
    '{"airHumidity":100.1}',
    '{"soilHumidity":0,"ts":"2026-12-12T10:00:00Z"}',
    '{"soilHumidity":1,"ts":"2026-12-12T10:00:00+01:00"}',
    '{"soilHumidity":1,"ts":"yesterday"}',
    '{"soilHumidity":-1}',
    '{"airTemperature":null}',
  ])('agrees with the API on %s', (payload) => {
    const api = TelemetryPayloadSchema.safeParse(JSON.parse(payload)).success;
    const gateway = 'forwarded' in deliver('planters/n1/telemetry', payload);
    expect(gateway).toBe(api);
  });
});
