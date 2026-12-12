import { LOGIN_LIMIT_PER_ADDRESS } from './login-attempts';
import {
  PASSWORD,
  createTestApp,
  signUp,
  uniqueEmail,
  type TestApp,
} from '../test/harness';

describe('auth', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('registers, starts a session and identifies the user', async () => {
    const { agent, id, email } = await signUp(t);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body).toEqual({ id, email });
  });

  it('sets a session cookie that scripts cannot read and cross-site posts do not carry', async () => {
    const res = await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: PASSWORD })
      .expect(201);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toMatch(/^session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('never returns or stores the password in the response', async () => {
    const res = await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: PASSWORD })
      .expect(201);
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    expect(Object.keys(res.body).sort()).toEqual(['email', 'id']);
  });

  it('treats emails case-insensitively', async () => {
    const email = uniqueEmail();
    await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email, password: PASSWORD })
      .expect(201);
    await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email: email.toUpperCase(), password: PASSWORD })
      .expect(409);
    await t
      .anonymous()
      .post('/api/auth/login')
      .send({ email: ` ${email.toUpperCase()} `, password: PASSWORD })
      .expect(200);
  });

  it('rejects invalid registrations', async () => {
    const post = (body: object) =>
      t.anonymous().post('/api/auth/register').send(body);
    await post({ email: 'not-an-email', password: PASSWORD }).expect(400);
    await post({ email: uniqueEmail(), password: 'short' }).expect(400);
    await post({ email: uniqueEmail(), password: 'x'.repeat(129) }).expect(400);
    await post({ email: uniqueEmail() }).expect(400);
  });

  it('enforces the password rules the sign-up form shows', async () => {
    const post = (password: string) =>
      t
        .anonymous()
        .post('/api/auth/register')
        .send({ email: uniqueEmail(), password });
    await post('all-lowercase-1').expect(400);
    await post('NoDigitsHere').expect(400);
    await post('Valid-password-1').expect(201);
  });

  it('answers a wrong password and an unknown email identically', async () => {
    const { email } = await signUp(t);
    const wrongPassword = await t
      .anonymous()
      .post('/api/auth/login')
      .send({ email, password: 'wrong-password' })
      .expect(401);
    const unknownEmail = await t
      .anonymous()
      .post('/api/auth/login')
      .send({ email: uniqueEmail(), password: 'wrong-password' })
      .expect(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('logs in with the right password', async () => {
    const { email, id } = await signUp(t);
    const agent = t.agent();
    const res = await agent
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    expect(res.body).toEqual({ id, email });
    await agent.get('/api/auth/me').expect(200);
  });

  describe('failed sign-ins per account', () => {
    const login = (email: string, password: string) =>
      t.anonymous().post('/api/auth/login').send({ email, password });
    const failUpToLimit = async (email: string) => {
      for (let i = 0; i < LOGIN_LIMIT_PER_ADDRESS.limit; i++) {
        await login(email, 'wrong-password').expect(401);
      }
    };

    it('refuses the account after the limit, even with the right password', async () => {
      const { email } = await signUp(t);
      await failUpToLimit(email);
      const res = await login(email, PASSWORD).expect(429);
      expect(res.body.message).toMatch(/too many failed sign-ins/i);
    });

    it('counts the address however it is typed', async () => {
      const { email } = await signUp(t);
      await failUpToLimit(` ${email.toUpperCase()} `);
      await login(email, PASSWORD).expect(429);
    });

    it('does not affect other accounts', async () => {
      const victim = await signUp(t);
      const other = await signUp(t);
      await failUpToLimit(victim.email);
      await login(other.email, PASSWORD).expect(200);
    });

    it('treats an unknown address like a known one', async () => {
      const email = uniqueEmail();
      await failUpToLimit(email);
      await login(email, 'wrong-password').expect(429);
    });

    it('counts concurrent attempts before any of them is answered', async () => {
      const { email } = await signUp(t);
      const results = await Promise.all(
        Array.from({ length: 25 }, () => login(email, 'wrong-password')),
      );
      const statuses = results.map((r) => r.status);
      expect(statuses.filter((s) => s === 401)).toHaveLength(
        LOGIN_LIMIT_PER_ADDRESS.limit,
      );
      expect(statuses.filter((s) => s === 429)).toHaveLength(
        25 - LOGIN_LIMIT_PER_ADDRESS.limit,
      );
    });

    it('starts counting again after a successful sign-in', async () => {
      const { email } = await signUp(t);
      for (let i = 0; i < LOGIN_LIMIT_PER_ADDRESS.limit - 1; i++) {
        await login(email, 'wrong-password').expect(401);
      }
      await login(email, PASSWORD).expect(200);
      await failUpToLimit(email);
      await login(email, PASSWORD).expect(429);
    });
  });

  it('logs out', async () => {
    const { agent } = await signUp(t);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('ends the session on the server, so a copied cookie stops working', async () => {
    const res = await t
      .anonymous()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: PASSWORD })
      .expect(201);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0].split(
      ';',
    )[0];
    const me = () => t.anonymous().get('/api/auth/me').set('Cookie', cookie);

    await me().expect(200);
    await t
      .anonymous()
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .expect(204);
    await me().expect(401);
  });

  it('logs out only the browser that asked', async () => {
    const { agent, email } = await signUp(t);
    const other = t.agent();
    await other
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);

    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
    await other.get('/api/auth/me').expect(200);
  });

  it('answers a logout without a session like any other', async () => {
    await t.anonymous().post('/api/auth/logout').expect(204);
    await t
      .anonymous()
      .post('/api/auth/logout')
      .set('Cookie', 'session=not.a.jwt')
      .expect(204);
  });

  it('rejects requests without a valid session', async () => {
    await t.anonymous().get('/api/auth/me').expect(401);
    await t
      .anonymous()
      .get('/api/auth/me')
      .set('Cookie', 'session=not.a.jwt')
      .expect(401);
    await t.anonymous().get('/api/planters').expect(401);
    await t.anonymous().get('/api/gateways').expect(401);
  });

  it('rejects a session signed with another secret', async () => {
    const { JwtService } = await import('@nestjs/jwt');
    const forged = await new JwtService({
      secret: 'some-other-secret-some-other-secret-00',
    }).signAsync({ sub: '00000000-0000-4000-8000-000000000000' });
    await t
      .anonymous()
      .get('/api/auth/me')
      .set('Cookie', `session=${forged}`)
      .expect(401);
  });

  it('refuses a correctly signed token that names no stored session', async () => {
    const { id } = await signUp(t);
    const { JwtService } = await import('@nestjs/jwt');
    const jwt = new JwtService({ secret: process.env['JWT_SECRET'] });
    // The format issued before sessions were stored.
    const legacy = await jwt.signAsync({ sub: id });
    const unknown = await jwt.signAsync({
      sub: id,
      sid: '00000000-0000-4000-8000-000000000000',
    });
    const malformed = await jwt.signAsync({ sub: id, sid: 'not-a-uuid' });
    for (const token of [legacy, unknown, malformed]) {
      await t
        .anonymous()
        .get('/api/auth/me')
        .set('Cookie', `session=${token}`)
        .expect(401);
    }
  });
});
