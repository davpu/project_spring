import type { AddressInfo } from 'node:net';
import type { LiveEvent } from '@org/shared';
import {
  PASSWORD,
  createTestApp,
  uniqueEmail,
  type TestApp,
} from '../test/harness';
import { LiveService, MAX_STREAMS_PER_USER } from './live.service';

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

  it('refuses streams past the per-user limit, and frees a slot on close', async () => {
    const me = await register();
    const live = t.app.get(LiveService);
    const open = async () => {
      const controller = new AbortController();
      const res = await fetch(`${base}/api/live`, {
        headers: { cookie: me.cookie },
        signal: controller.signal,
      });
      return { res, controller };
    };

    const streams = [];
    for (let i = 0; i < MAX_STREAMS_PER_USER; i++) streams.push(await open());
    expect(streams.every((s) => s.res.status === 200)).toBe(true);
    expect(live.streams(me.id)).toBe(MAX_STREAMS_PER_USER);

    const refused = await open();
    expect(refused.res.status).toBe(429);

    // Another user is not affected.
    const other = await register();
    const theirs = await fetch(`${base}/api/live`, {
      headers: { cookie: other.cookie },
      signal: AbortSignal.timeout(2000),
    });
    expect(theirs.status).toBe(200);

    streams[0].controller.abort();
    await vi.waitFor(() =>
      expect(live.streams(me.id)).toBe(MAX_STREAMS_PER_USER - 1),
    );
    const again = await open();
    expect(again.res.status).toBe(200);

    for (const s of [...streams, again]) s.controller.abort();
    await vi.waitFor(() => expect(live.streams(me.id)).toBe(0));
  });

  describe('once the session is revoked', () => {
    let fast: TestApp;
    let fastBase: string;
    beforeAll(async () => {
      fast = await createTestApp({ pingIntervalMs: 50 });
      const server = fast.app.getHttpServer();
      await new Promise<void>((resolve) => server.listen(0, resolve));
      fastBase = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });
    afterAll(() => fast.close());

    /** Opens the stream and resolves with everything it sent once it ends. */
    const openStream = async (cookie: string) => {
      const res = await fetch(`${fastBase}/api/live`, { headers: { cookie } });
      expect(res.status).toBe(200);
      return res.text();
    };

    it('keeps pinging while the session is live', async () => {
      const res = await fast
        .anonymous()
        .post('/api/auth/register')
        .send({ email: uniqueEmail(), password: PASSWORD })
        .expect(201);
      const cookie = (
        res.headers['set-cookie'] as unknown as string[]
      )[0].split(';')[0];
      const controller = new AbortController();
      const stream = await fetch(`${fastBase}/api/live`, {
        headers: { cookie },
        signal: controller.signal,
      });
      if (!stream.body) throw new Error('no body');
      const reader = stream.body.getReader();
      const decoder = new TextDecoder();
      let text = '';
      while ((text.match(/event: ping/g) ?? []).length < 3) {
        const { value, done } = await reader.read();
        if (done) throw new Error(`stream ended early: ${text}`);
        text += decoder.decode(value);
      }
      controller.abort();
    });

    it('ends the stream after a logout from another copy of the cookie', async () => {
      const res = await fast
        .anonymous()
        .post('/api/auth/register')
        .send({ email: uniqueEmail(), password: PASSWORD })
        .expect(201);
      const cookie = (
        res.headers['set-cookie'] as unknown as string[]
      )[0].split(';')[0];
      const ended = openStream(cookie);
      await new Promise((resolve) => setTimeout(resolve, 120));

      await fast
        .anonymous()
        .post('/api/auth/logout')
        .set('Cookie', cookie)
        .expect(204);

      // Resolves only because the server closed the response.
      await ended;
      await fetch(`${fastBase}/api/live`, { headers: { cookie } }).then((r) =>
        expect(r.status).toBe(401),
      );
    });

    it('ends the stream of every browser after a password reset', async () => {
      const email = uniqueEmail();
      const res = await fast
        .anonymous()
        .post('/api/auth/register')
        .send({ email, password: PASSWORD })
        .expect(201);
      const cookie = (
        res.headers['set-cookie'] as unknown as string[]
      )[0].split(';')[0];
      const ended = openStream(cookie);

      await fast
        .anonymous()
        .post('/api/auth/forgot-password')
        .send({ email })
        .expect(202);
      const [message] = fast.mail.send.mock.calls.at(-1) as [{ text: string }];
      const token = /token=([A-Za-z0-9_-]+)/.exec(message.text)?.[1];
      await fast
        .anonymous()
        .post('/api/auth/reset-password')
        .send({ token, password: 'Brand-new-password2' })
        .expect(204);

      await ended;
    });
  });
});
