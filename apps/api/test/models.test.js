import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import * as models from '../src/models/index.js';
import { loadCatalog } from '../src/services/catalog/loadCatalog.js';
import { PLACEHOLDER_STOCK, seedDatabase } from '../src/services/catalog/seedDatabase.js';
import { nextOrderNumber } from '../src/services/orderNumber.js';

const { Brand, Collection, Content, Coupon, Order, Payment, Product, StoreSettings, User } = models;
const id = () => new mongoose.Types.ObjectId();
let mongo;
let catalog;

before(async () => {
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await Promise.all(Object.values(models).map((m) => m.init?.()));
  catalog = await loadCatalog();
});

after(async () => {
  await disconnectDb();
  await mongo.stop();
});

test('seed loads the whole catalog and marks stock as placeholder', async () => {
  const created = await seedDatabase(catalog);
  assert.equal(created.products, catalog.products.length);
  assert.equal(created.collections, catalog.collections.length);
  assert.equal(created.settings, 1);

  const alien = await Product.findOne({ slug: 'alien-mugler-edp' }).populate('brand category');
  assert.equal(alien.brand.name, 'Mugler');
  assert.equal(alien.category.slug, 'decants');
  assert.ok(alien.minPriceCents > 0 && alien.maxPriceCents >= alien.minPriceCents);
  assert.ok(alien.variants.every((v) => v.stockIsPlaceholder && [0, PLACEHOLDER_STOCK].includes(v.stock)));

  const soldOut = catalog.products.filter((p) => p.variants.every((v) => !v.available)).length;
  assert.equal(await Product.countDocuments({ inStock: false }), soldOut);

  const home = await Content.findOne({ key: 'home' });
  assert.equal(home.sections.length, 15);
  assert.equal(home.sections.find((s) => s.type === 'testimonials').enabled, false);
  const settings = await StoreSettings.getCurrent();
  assert.equal(settings.contact.whatsapp, '');
  assert.ok(settings.needsConfirmation.includes('contact.whatsapp'));
});

test('seed can be re-run without duplicating or overwriting', async () => {
  await Product.updateOne(
    { slug: 'alien-mugler-edp' },
    { $set: { 'variants.0.priceCents': 12345, name: 'Renommé' } },
  );
  const mugler = await Collection.findOne({ slug: 'parfums-femme' });
  await Collection.updateOne({ _id: mugler._id }, { $pop: { products: 1 } });

  const created = await seedDatabase(catalog);
  assert.deepEqual(Object.values(created).filter(Boolean), []);
  const alien = await Product.findOne({ slug: 'alien-mugler-edp' });
  assert.equal(alien.variants[0].priceCents, 12345);
  assert.equal(alien.name, 'Renommé');
  assert.equal((await Collection.findById(mugler._id)).products.length, mugler.products.length - 1);
  assert.equal(await Product.countDocuments(), catalog.products.length);
});

test('search fields are accent-free and include notes', async () => {
  const product = await Product.findOne({ slug: 'alien-mugler-edp' }).select('+searchName +searchText');
  assert.match(product.searchName, /mugler/);
  assert.match(product.searchText, /jasmin sambac/);
  assert.match(product.searchText, /oriental boise/);
});

test('unique indexes: slug, email, coupon code, SKU across products', async () => {
  await Brand.create({ name: 'A', slug: 'unique-a' });
  await assert.rejects(Brand.create({ name: 'B', slug: 'unique-a' }), { code: 11000 });
  await User.create({ email: 'Client@Example.com' });
  await assert.rejects(User.create({ email: 'client@example.com' }), { code: 11000 });
  // Two accounts without a Google id must both be allowed.
  await User.create({ email: 'other@example.com' });
  await Coupon.create({ code: 'bienvenue', type: 'percent', value: 10 });
  await assert.rejects(Coupon.create({ code: 'BIENVENUE', type: 'fixed', value: 100 }), { code: 11000 });
  const existing = await Product.findOne({ 'variants.0.sku': { $exists: true } });
  await assert.rejects(
    Product.create({
      name: 'Copie',
      slug: 'copie',
      type: 'decant',
      variants: [{ label: '5 ml', priceCents: 100, sku: existing.variants[0].sku }],
    }),
    { code: 11000 },
  );
});

test('product availability follows active variants', async () => {
  const product = await Product.create({
    name: 'Test',
    slug: 'test-stock',
    type: 'decant',
    variants: [
      { label: '5 ml', priceCents: 5000, stock: 1 },
      { label: '10 ml', priceCents: 9000, stock: 5, active: false },
    ],
  });
  assert.deepEqual([product.minPriceCents, product.maxPriceCents, product.inStock], [5000, 5000, true]);
  await Product.updateOne({ _id: product._id }, { $set: { 'variants.0.stock': 0 } });
  await Product.refreshAvailability(product._id);
  assert.equal((await Product.findById(product._id)).inStock, false);
  await assert.rejects(Product.create({ name: 'Vide', slug: 'vide', type: 'decant', variants: [] }));
});

test('orders reject totals that do not add up', async () => {
  const order = {
    number: 'JS-26-90001',
    customer: { fullName: 'Client', phone: '+212612345678' },
    shippingAddress: { city: 'Rabat', address: 'Rue de test' },
    items: [
      {
        product: id(),
        variantId: id(),
        name: 'P',
        variantLabel: '5 ml',
        unitPriceCents: 9000,
        quantity: 2,
        lineTotalCents: 18000,
      },
    ],
    subtotalCents: 18000,
    shippingCents: 3500,
    totalCents: 21500,
    paymentMethod: 'cod',
  };
  await new Order(order).validate();
  await assert.rejects(new Order({ ...order, totalCents: 1 }).validate(), /Total does not match/);
  await assert.rejects(new Order({ ...order, items: [{ ...order.items[0], lineTotalCents: 5 }] }).validate());
  await assert.rejects(new Order({ ...order, items: [] }).validate());
});

test('coupon limits and payment replay protection', async () => {
  await assert.rejects(new Coupon({ code: 'X', type: 'percent', value: 150 }).validate());
  const payment = { order: id(), provider: 'demo', amountCents: 100, providerReference: 'tx-1' };
  await Payment.create(payment);
  await assert.rejects(Payment.create(payment), { code: 11000 });
});

test('order numbers are sequential and unique under concurrency', async () => {
  const now = new Date('2026-06-01T00:00:00Z');
  const numbers = await Promise.all(Array.from({ length: 10 }, () => nextOrderNumber({ now })));
  assert.equal(new Set(numbers).size, 10);
  assert.ok(numbers.includes('JS-26-00001') && numbers.includes('JS-26-00010'));
});
