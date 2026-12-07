// The admin API: closed to everyone but the listed addresses, and careful with stock.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import * as models from '../src/models/index.js';
import { createSessions } from '../src/services/auth.js';
import { loadCatalog } from '../src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../src/services/catalog/seedDatabase.js';
import { signUpload } from '../src/services/uploads.js';

const { Order, Payment, Product, User } = models;
const uploads = mkdtempSync(path.join(tmpdir(), 'js-uploads-'));
const env = readEnv({
  NODE_ENV: 'test',
  UPLOADS_DIR: uploads,
  JWT_SECRET: 'x'.repeat(40),
  ADMIN_EMAILS: 'owner@example.com',
});
let mongo;
let server;
let base;
let admin;
let customer;

function cookieFor(user) {
  let cookie;
  createSessions(env).start({ cookie: (name, value) => (cookie = `${name}=${value}`) }, user);
  return cookie;
}

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await Promise.all(Object.values(models).map((m) => m.init?.()));
  await seedDatabase(await loadCatalog());
  server = createApp(env).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  admin = cookieFor(await User.create({ email: 'owner@example.com', role: 'admin' }));
  // A stored role is not enough: the address must still be on the list.
  customer = cookieFor(await User.create({ email: 'other@example.com', role: 'admin' }));
});

after(async () => {
  server.close();
  await disconnectDb();
  await mongo.stop();
  rmSync(uploads, { recursive: true, force: true });
});

const call = async (path, { method = 'GET', body, cookie = admin } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  return [res.status, await res.json()];
};

test('every admin route is refused to visitors and to unlisted accounts', async () => {
  const routes = ['/admin/stats', '/admin/orders', '/admin/products', '/admin/customers', '/admin/options'];
  for (const path of routes) {
    assert.equal((await call(path, { cookie: null }))[0], 401, path);
    assert.equal((await call(path, { cookie: customer }))[0], 403, path);
    assert.equal((await call(path))[0], 200, path);
  }
  assert.equal((await call('/admin/products', { method: 'POST', body: {}, cookie: null }))[0], 401);
});

async function placeOrder(quantity) {
  const product = await Product.findOne({ slug: 'chanel-n-5' });
  await Product.updateOne({ _id: product._id }, { 'variants.0.stock': 10 });
  const [status, receipt] = await call('/orders', {
    method: 'POST',
    cookie: null,
    body: {
      items: [{ productId: String(product._id), variantId: String(product.variants[0]._id), quantity }],
      customer: { fullName: 'Lina Test', phone: '0612345678' },
      shippingAddress: { city: 'Rabat', address: '12 rue des Essais' },
      paymentMethod: 'cod',
    },
  });
  assert.equal(status, 201);
  const order = await Order.findOne({ number: receipt.number });
  return { id: String(order._id), productId: product._id };
}
const stock = async (id) => (await Product.findById(id)).variants[0].stock;
const move = (id, status) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status } });

test('orders move only along allowed steps, and delivery marks cash as paid', async () => {
  const { id } = await placeOrder(1);
  assert.equal((await move(id, 'delivered'))[0], 409);
  for (const status of ['confirmed', 'preparing', 'shipped', 'delivered']) {
    assert.equal((await move(id, status))[0], 200, status);
  }
  const [, order] = await call(`/admin/orders/${id}`);
  assert.equal(order.paymentStatus, 'paid');
  assert.equal(order.history.length, 5);
  assert.equal((await Payment.findOne({ order: id })).status, 'paid');
  const [, found] = await call('/admin/orders?q=0612345678');
  assert.ok(found.total >= 1);
});

test('cancelling gives the stock back exactly once', async () => {
  const { id, productId } = await placeOrder(3);
  assert.equal(await stock(productId), 7);
  assert.equal((await move(id, 'cancelled'))[0], 200);
  assert.equal(await stock(productId), 10);
  assert.equal((await move(id, 'confirmed'))[0], 409);
  await move(id, 'cancelled');
  assert.equal(await stock(productId), 10);
});

test('editing a product keeps sales made while the form was open', async () => {
  const product = await Product.findOne({ slug: 'chanel-n-5' });
  await Product.updateOne({ _id: product._id }, { 'variants.0.stock': 10 });
  const [, form] = await call(`/admin/products/${product._id}`);
  // Two bottles sell, then the editor adds five to the figure they had seen.
  await Product.updateOne({ _id: product._id }, { 'variants.0.stock': 8 });
  form.variants[0].stock += 5;
  form.variants[0].priceCents = 9900;
  const [status] = await call(`/admin/products/${product._id}`, { method: 'PUT', body: form });
  assert.equal(status, 200);
  const saved = await Product.findById(product._id);
  assert.equal(saved.variants[0].stock, 13);
  assert.equal(String(saved.variants[0]._id), form.variants[0].id);
  assert.equal(saved.minPriceCents, 9900);
});

test('a new product appears in the shop with its collection', async () => {
  const [, options] = await call('/admin/options');
  const women = options.collections.find((c) => c.name.includes('Femme'));
  const body = {
    name: 'Essai Été',
    type: 'decant',
    collectionIds: [women.id],
    notes: { top: ['Citron'], heart: [], base: [] },
    images: [],
    variants: [{ label: '5 ml', sizeMl: 5, priceCents: 5000, stock: 4 }],
  };
  const [status, created] = await call('/admin/products', { method: 'POST', body });
  assert.equal(status, 201);
  const [, page] = await call('/products/essai-ete', { cookie: null });
  assert.equal(page.product.name, 'Essai Été');
  const [, search] = await call('/products?q=citron', { cookie: null });
  assert.ok(search.items.some((p) => p.slug === 'essai-ete'));
  assert.equal((await call('/admin/products', { method: 'POST', body }))[0], 409);
  const bad = { ...body, name: 'Autre', images: [{ url: 'javascript:alert(1)' }] };
  assert.equal((await call('/admin/products', { method: 'POST', body: bad }))[0], 400);
  assert.ok(created.id);
});

test('without an image service, pictures are kept locally, except in production', async () => {
  assert.deepEqual(await call('/admin/uploads/sign', { method: 'POST' }), [200, { local: true }]);
  const send = (body) =>
    fetch(`${base}/admin/uploads/local`, {
      method: 'POST',
      headers: { cookie: admin, 'content-type': 'image/png' },
      body,
    });
  assert.equal((await send(Buffer.from('<svg onload=alert(1)>'))).status, 400);
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const saved = await send(png);
  assert.equal(saved.status, 201);
  const { url } = await saved.json();
  const served = await fetch(new URL(url, base));
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), png);
  assert.throws(() => signUpload({ NODE_ENV: 'production' }), { code: 'uploads_unavailable' });
});
