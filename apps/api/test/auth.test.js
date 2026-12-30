// Sign-in, the session cookie and what a customer may see. Google itself is not contacted.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import { Order, User } from '../src/models/index.js';
import { createSessions, userFromGithub, userFromGoogle } from '../src/services/auth.js';

const env = readEnv({
  NODE_ENV: 'test',
  JWT_SECRET: 'x'.repeat(40),
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  GITHUB_CLIENT_ID: 'test-gh',
  GITHUB_CLIENT_SECRET: 'test-gh-secret',
  ADMIN_EMAILS: 'Owner@Example.com',
});
let mongo;
let server;
let base;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await User.init();
  server = createApp(env).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await disconnectDb();
  await mongo.stop();
});

const profile = (id, email, verified = true) => ({
  id,
  displayName: 'Lina',
  emails: [{ value: email, verified }],
});

function cookieFor(user) {
  let cookie;
  createSessions(env).start({ cookie: (name, value) => (cookie = `${name}=${value}`) }, user);
  return cookie;
}
const call = (path, { cookie, method = 'GET', body, headers } = {}) =>
  fetch(`${base}${path}`, {
    method,
    redirect: 'manual',
    headers: { ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }), ...headers },
    body: body && JSON.stringify(body),
  });

test('only a verified email makes an account, and only listed emails are admins', async () => {
  assert.equal(await userFromGoogle(env, profile('1', 'a@example.com', false)), null);
  const customer = await userFromGoogle(env, profile('2', 'Client@Example.com'));
  assert.deepEqual([customer.email, customer.role], ['client@example.com', 'customer']);
  const owner = await userFromGoogle(env, profile('3', 'owner@example.com'));
  assert.equal(owner.role, 'admin');
  await userFromGoogle(env, profile('2', 'client@example.com'));
  assert.equal(await User.countDocuments(), 2);
});

test('starting sign-in goes to Google with a state tied to a cookie', async () => {
  const res = await call('/auth/google?next=//evil.example');
  assert.equal(res.status, 302);
  const target = new URL(res.headers.get('location'));
  assert.equal(target.hostname, 'accounts.google.com');
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /js_oauth=.*HttpOnly/);
  const state = JSON.parse(decodeURIComponent(cookie.match(/js_oauth=([^;]+)/)[1]));
  assert.equal(state.state, target.searchParams.get('state'));
  // An off-site destination is replaced by the account page.
  assert.equal(state.next, '/fr/compte');
});

test('a return from Google with the wrong state signs nobody in', async () => {
  const res = await call('/auth/google/callback?code=abc&state=forged');
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location'), /connexion=echec/);
  assert.ok(!res.headers.get('set-cookie')?.includes('js_session='));
});

test('the session cookie identifies the customer; others see nothing', async () => {
  assert.deepEqual(await (await call('/auth/me')).json(), { user: null });
  assert.equal((await call('/account/orders')).status, 401);
  assert.equal((await call('/auth/me', { cookie: 'js_session=forged' }).then((r) => r.json())).user, null);

  const user = await User.findOne({ email: 'client@example.com' });
  const cookie = cookieFor(user);
  assert.equal((await (await call('/auth/me', { cookie })).json()).user.email, 'client@example.com');
  const line = { product: user._id, variantId: user._id, name: 'N', variantLabel: '5 ml', quantity: 1 };
  const base = {
    customer: { fullName: 'Lina', phone: '+212612345678' },
    shippingAddress: { city: 'Rabat', address: '1 rue A' },
    items: [{ ...line, unitPriceCents: 100, lineTotalCents: 100 }],
    subtotalCents: 100,
    shippingCents: 0,
    totalCents: 100,
    paymentMethod: 'cod',
  };
  await Order.create([
    { ...base, number: 'JS-1', user: user._id },
    { ...base, number: 'JS-2' },
  ]);
  const orders = await (await call('/account/orders', { cookie })).json();
  assert.deepEqual(
    orders.items.map((o) => o.number),
    ['JS-1'],
  );
});

test('a customer cannot change their email or role, and other sites cannot write', async () => {
  const cookie = cookieFor(await User.findOne({ email: 'client@example.com' }));
  const body = { name: 'Lina B', phone: '0612345678', city: 'Fès', address: '' };
  const put = (extra, headers) =>
    call('/account/profile', { cookie, method: 'PUT', body: { ...body, ...extra }, headers });
  assert.equal((await put({ role: 'admin' })).status, 400);
  assert.equal((await put({}, { origin: 'https://evil.example' })).status, 403);
  const ok = await (await put()).json();
  assert.deepEqual([ok.user.phone, ok.user.role], ['+212612345678', 'customer']);
});

test('email and password: sign up, sign in, wrong password, duplicate email', async () => {
  const body = { name: 'Sara', email: 'Sara@Example.com', password: 'correct horse' };
  const created = await call('/auth/register', { method: 'POST', body });
  assert.equal(created.status, 201);
  assert.match(created.headers.get('set-cookie'), /js_session=.*HttpOnly/);
  const user = (await created.json()).user;
  assert.deepEqual([user.email, user.role, 'passwordHash' in user], ['sara@example.com', 'customer', false]);
  const stored = await User.findOne({ email: 'sara@example.com' }).select('+passwordHash');
  assert.ok(stored.passwordHash.startsWith('scrypt$') && !stored.passwordHash.includes('correct horse'));

  assert.equal((await call('/auth/register', { method: 'POST', body })).status, 409);
  assert.equal(
    (await call('/auth/register', { method: 'POST', body: { ...body, email: 'x@y.com', password: 'short' } }))
      .status,
    400,
  );

  const login = (password, email = 'sara@example.com') =>
    call('/auth/login', { method: 'POST', body: { email, password } });
  const ok = await login('correct horse');
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await (await call('/auth/me', { cookie })).json()).user.email, 'sara@example.com');
  assert.equal((await login('wrong password')).status, 401);
  assert.equal((await login('whatever', 'nobody@example.com')).status, 401);
  // A Google-only account has no password to guess.
  assert.equal((await login('anything', 'client@example.com')).status, 401);
});

test('an unproven password account is never an administrator, and Google takes the address over', async () => {
  await call('/auth/register', {
    method: 'POST',
    body: { name: 'Fake', email: 'owner2@example.com', password: 'attacker pass' },
  });
  const adminEnv = readEnv({
    ...env,
    NODE_ENV: 'test',
    JWT_SECRET: 'x'.repeat(40),
    ADMIN_EMAILS: 'owner2@example.com',
  });
  const squatter = await User.findOne({ email: 'owner2@example.com' });
  assert.equal(squatter.emailVerified, false);
  const rejected = await createApp(adminEnv).listen(0);
  try {
    const url = `http://127.0.0.1:${rejected.address().port}/api/admin/orders`;
    const res = await fetch(url, { headers: { cookie: cookieFor(squatter) } });
    assert.equal(res.status, 403);
  } finally {
    rejected.close();
  }
  // The real owner signs in with Google: the squatter's password stops working.
  const real = await userFromGoogle(adminEnv, profile('900', 'owner2@example.com'));
  assert.equal(real.role, 'admin');
  assert.equal(real.emailVerified, true);
  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'owner2@example.com', password: 'attacker pass' },
  });
  assert.equal(login.status, 401);
});

test('GitHub: only a verified email makes an account, the primary one preferred', async () => {
  const github = (id, emails) => ({ id, username: 'gh-user', displayName: null, emails });
  assert.equal(await userFromGithub(env, github(5, [{ value: 'u@example.com', verified: false }])), null);
  const user = await userFromGithub(
    env,
    github(6, [
      { value: 'other@example.com', verified: true },
      { value: 'main@example.com', verified: true, primary: true },
    ]),
  );
  assert.deepEqual([user.email, user.githubId, user.name], ['main@example.com', '6', 'gh-user']);
  assert.deepEqual(await (await call('/auth/providers')).json(), {
    google: true,
    github: true,
    password: true,
  });
  const res = await call('/auth/github');
  assert.equal(new URL(res.headers.get('location')).hostname, 'github.com');
});

test('for any customer, a password set before Google or GitHub proved the email stops working', async () => {
  for (const [email, via] of [
    ['cust-google@example.com', (e) => userFromGoogle(env, profile('801', e))],
    [
      'cust-github@example.com',
      (e) =>
        userFromGithub(env, {
          id: 802,
          username: 'c',
          emails: [{ value: e, verified: true, primary: true }],
        }),
    ],
  ]) {
    const body = { name: 'Squatter', email, password: 'attacker pass' };
    assert.equal((await call('/auth/register', { method: 'POST', body })).status, 201);
    const owner = await via(email);
    assert.equal(owner.role, 'customer');
    const stored = await User.findOne({ email }).select('+passwordHash');
    assert.equal(stored.passwordHash, undefined);
    assert.equal(
      (await call('/auth/login', { method: 'POST', body: { email, password: 'attacker pass' } })).status,
      401,
    );
  }
});
