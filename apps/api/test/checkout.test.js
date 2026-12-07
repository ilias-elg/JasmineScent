// Guest checkout: the server prices everything, and stock can never be sold twice.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import * as models from '../src/models/index.js';
import { loadCatalog } from '../src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../src/services/catalog/seedDatabase.js';

const { Coupon, Order, Payment, Product, StoreSettings } = models;
let mongo;
let server;
let base;
let product;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await Promise.all(Object.values(models).map((m) => m.init?.()));
  await seedDatabase(await loadCatalog());
  server = createApp(readEnv({ NODE_ENV: 'test' })).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  product = await Product.findOne({ slug: 'chanel-n-5' });
});

after(async () => {
  server.close();
  await disconnectDb();
  await mongo.stop();
});

const post = async (path, body) => {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return [res.status, await res.json()];
};
const line = (quantity, index = 0) => ({
  productId: String(product._id),
  variantId: String(product.variants[index]._id),
  quantity,
});
const order = (items, extra) => ({
  items,
  customer: { fullName: 'Lina Test', phone: '06 12 34 56 78' },
  shippingAddress: { city: 'Rabat', address: '12 rue des Essais' },
  paymentMethod: 'cod',
  ...extra,
});
const stockOf = async (index = 0) => (await Product.findById(product._id)).variants[index].stock;
const setStock = (index, stock) =>
  Product.updateOne({ _id: product._id }, { [`variants.${index}.stock`]: stock });

test('a quote uses database prices, city fees and the free delivery threshold', async () => {
  await StoreSettings.updateOne(
    {},
    { 'shipping.cityFees': [{ city: 'Fès', feeCents: 5000 }], 'shipping.freeThresholdCents': 100_000 },
  );
  const [status, quote] = await post('/cart/quote', { items: [line(1), line(1)], city: 'fes' });
  assert.equal(status, 200);
  assert.equal(quote.lines.length, 1);
  assert.equal(quote.subtotalCents, product.variants[0].priceCents * 2);
  assert.equal(quote.shippingCents, 5000);
  assert.equal(quote.totalCents, quote.subtotalCents + 5000);
  assert.ok(!('sku' in quote.lines[0]));
  const [, big] = await post('/cart/quote', { items: [line(10, 2)] });
  assert.equal(big.shippingCents, 0);
});

test('an order stores server prices, takes stock and records an unpaid payment', async () => {
  const before = await stockOf();
  const [status, receipt] = await post('/orders', order([line(2)]));
  assert.equal(status, 201);
  assert.match(receipt.number, /^JS-\d\d-\d{5}$/);
  assert.equal(receipt.customer.phone, '+212612345678');
  assert.equal(receipt.subtotalCents, product.variants[0].priceCents * 2);
  assert.equal(await stockOf(), before - 2);
  const stored = await Order.findOne({ number: receipt.number });
  assert.equal(stored.status, 'pending');
  const payment = await Payment.findOne({ order: stored._id });
  assert.deepEqual(
    [payment.provider, payment.status, payment.amountCents],
    ['cod', 'unpaid', stored.totalCents],
  );
});

test('prices sent by the browser are rejected', async () => {
  const cheap = order([{ ...line(1), priceCents: 1 }]);
  assert.equal((await post('/orders', cheap))[0], 400);
  assert.equal((await post('/orders', order([line(1)], { totalCents: 1 })))[0], 400);
});

test('too little stock refuses the whole order and changes nothing', async () => {
  await setStock(0, 5);
  await setStock(1, 0);
  const count = await Order.countDocuments();
  const [status, body] = await post('/orders', order([line(1, 0), line(1, 1)]));
  assert.equal(status, 409);
  assert.equal(body.error.code, 'out_of_stock');
  assert.equal(await stockOf(0), 5);
  assert.equal(await Order.countDocuments(), count);
});

test('buyers racing for the last bottle: exactly one gets it', async () => {
  await setStock(2, 1);
  const results = await Promise.all([1, 2, 3, 4].map(() => post('/orders', order([line(1, 2)]))));
  assert.deepEqual(results.map(([status]) => status).sort(), [201, 409, 409, 409]);
  assert.equal(await stockOf(2), 0);
});

test('coupons are checked and counted by the server', async () => {
  await setStock(0, 20);
  await Coupon.create({ code: 'bienvenue', type: 'percent', value: 10, maxUses: 1 });
  const [, quote] = await post('/cart/quote', { items: [line(2)], couponCode: 'Bienvenue' });
  assert.equal(quote.discountCents, Math.round(quote.subtotalCents / 10));
  const [status, receipt] = await post('/orders', order([line(2)], { couponCode: 'BIENVENUE' }));
  assert.equal(status, 201);
  assert.equal(receipt.discountCents, quote.discountCents);
  const [again, body] = await post('/orders', order([line(1)], { couponCode: 'BIENVENUE' }));
  assert.deepEqual([again, body.error.code], [409, 'coupon_expired']);
  const [, unknown] = await post('/cart/quote', { items: [line(1)], couponCode: 'NOPE' });
  assert.deepEqual([unknown.coupon.problem, unknown.discountCents], ['unknown', 0]);
});

test('a payment method that is switched off is refused', async () => {
  const [status, body] = await post('/orders', order([line(1)], { paymentMethod: 'online' }));
  assert.deepEqual([status, body.error.code], [400, 'payment_unavailable']);
});
