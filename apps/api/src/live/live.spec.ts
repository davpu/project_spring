import type { AddressInfo } from 'node:net';
import type { LiveEvent } from '@org/shared';
import {
  PASSWORD,
  createTestApp,
  uniqueEmail,
  type TestApp,
} from '../test/harness';
import { LiveService } from './live.service';

describe('GET /api/live', () => {
  let t: TestApp;
  let base: string;
  beforeAll(async () => {
    t = await createTestApp();
    const server = t.app.getHttpServer();
    await new Promise<void>((resolve) => server.listen(0, resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => t.close());

  const register = async () => {
    const res = await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: PASSWORD })
      .expect(201);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
    return { id: res.body.id as string, cookie: cookie.split(';')[0] };
  };

  const event = (planterId: string): LiveEvent => ({
    type: 'reading',
    planterId,
    gatewayId: 'g1',
    time: '2026-05-01T10:00:00.000Z',
    values: { soilHumidity: 40 },
  });

  it('needs a session', async () => {
    await t.anonymous().get('/api/live').expect(401);
  });

  it("streams the user's own events as named server-sent events", async () => {
    const me = await register();
    const other = await register();
    const controller = new AbortController();
    const res = await fetch(`${base}/api/live`, {
      headers: { cookie: me.cookie },
      signal: controller.signal,
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/event-stream/);

    const live = t.app.get(LiveService);
    live.publish(other.id, event('not-mine'));
    live.publish(me.id, event('mine'));

    if (!res.body) throw new Error('no body');
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    while (!text.includes('\n\n')) {
      const { value } = await reader.read();
      text += decoder.decode(value);
    }
    controller.abort();

    expect(text).toContain('event: reading\n');
    expect(text).toContain(`data: ${JSON.stringify(event('mine'))}\n`);
    expect(text).not.toContain('not-mine');
  });
});
