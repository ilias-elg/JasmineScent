// Sign-in, the session cookie and what a customer may see. Google itself is not contacted.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import { Order, User } from '../src/models/index.js';
import { createSessions, userFromGoogle } from '../src/services/auth.js';

const env = readEnv({
  NODE_ENV: 'test',
  JWT_SECRET: 'x'.repeat(40),
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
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
