import test from 'node:test';
import assert from 'node:assert/strict';
import { toCents, formatMAD, normalizeMoroccanPhone, slugify, checkoutSchema } from '../src/index.js';

test('money: converts dirhams to centimes and formats as DH', () => {
  assert.equal(toCents('120.00'), 12000);
  assert.equal(toCents('0,5'), 50);
  assert.equal(toCents(null), null);
  assert.throws(() => toCents('-3'));
  assert.equal(formatMAD(12000), '120 DH');
  assert.equal(formatMAD(125050), '1 250,50 DH');
  assert.equal(formatMAD(0), '0 DH');
});

test('phone: accepts Moroccan formats and rejects others', () => {
  for (const input of ['0612345678', '+212 612-345678', '00212612345678', '+212 (0)6 12 34 56 78']) {
    assert.equal(normalizeMoroccanPhone(input), '+212612345678', input);
  }
  assert.equal(normalizeMoroccanPhone('0712345678'), '+212712345678');
  assert.equal(normalizeMoroccanPhone('0522345678'), '+212522345678');
  for (const input of ['0812345678', '061234567', '+33612345678', 'abc', '', undefined]) {
    assert.equal(normalizeMoroccanPhone(input), null, String(input));
  }
});

test('slugify handles French accents', () => {
  assert.equal(slugify("L'Élixir Cœur & Rose"), 'l-elixir-coeur-et-rose');
});

test('checkout: normalizes the phone and refuses client-sent prices', () => {
  const base = {
    items: [{ productId: 'a'.repeat(24), variantId: 'b'.repeat(24), quantity: 2 }],
    customer: { fullName: 'Client Test', phone: '06 12 34 56 78' },
    shippingAddress: { city: 'Casablanca', address: '12 rue de test' },
    paymentMethod: 'cod',
  };
  assert.equal(checkoutSchema.parse(base).customer.phone, '+212612345678');
  assert.equal(checkoutSchema.safeParse({ ...base, total: 1 }).success, false);
  assert.equal(
    checkoutSchema.safeParse({ ...base, items: [{ ...base.items[0], unitPrice: 1 }] }).success,
    false,
  );
  assert.equal(checkoutSchema.safeParse({ ...base, items: [] }).success, false);
});
