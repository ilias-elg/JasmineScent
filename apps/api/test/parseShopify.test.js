import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog, parseDescription, parseProduct } from '../src/services/catalog/parseShopify.js';

const product = (overrides) => ({
  id: 1,
  title: 'Alien Mugler edp',
  handle: 'alien-mugler-edp',
  body_html:
    '<p>Alien de Mugler est un parfum Oriental Boisé pour femme. Alien a été lancé en 2005. Alien a été créé par Dominique Ropion et Laurent Bruyere. La note de tête est Jasmin Sambac; la note de coeur est Bois de cachemire; les notes de fond sont Ambre, Musc et Vanille.</p>',
  images: [{ id: 9, src: 'https://cdn.example/a.jpg?v=1', width: 10, height: 20 }],
  variants: [{ id: 11, title: '5 ml', price: '90.00', compare_at_price: null, available: true }],
  ...overrides,
});

test('reads brand, family, year, perfumers and notes from the French sentences', () => {
  const p = parseProduct(product(), 'parfums-femme');
  assert.equal(p.brand, 'Mugler');
  assert.equal(p.family, 'Oriental Boisé');
  assert.deepEqual(p.familyKeys, ['oriental', 'woody']);
  assert.equal(p.gender, 'women');
  assert.equal(p.launchYear, 2005);
  assert.deepEqual(p.perfumers, ['Dominique Ropion', 'Laurent Bruyere']);
  assert.deepEqual(p.notes, {
    top: ['Jasmin Sambac'],
    heart: ['Bois de cachemire'],
    base: ['Ambre', 'Musc', 'Vanille'],
  });
  assert.equal(p.variants[0].priceCents, 9000);
  assert.equal(p.variants[0].sizeMl, 5);
  assert.equal(p.images[0].file, 'products/alien-mugler-edp/1-9.jpg');
});

test('leaves fields empty when the text does not state them', () => {
  const p = parseProduct(
    product({ title: 'Mystère', handle: 'mystere', body_html: '<p>Une senteur boisée inoubliable.</p>' }),
  );
  assert.equal(p.brand, undefined);
  assert.equal(p.gender, undefined);
  assert.equal(p.launchYear, undefined);
  assert.equal(p.concentration, undefined);
  assert.equal(p.family, '');
  assert.deepEqual(p.notes, { top: [], heart: [], base: [] });
});

test('a family can be absent and a product can be for both', () => {
  assert.equal(
    parseDescription('X de Eau de Parfum de Carolina Herrera est un parfum pour femme.').family,
    '',
  );
  assert.equal(parseDescription('A de Guerlain est un parfum Floral pour homme et femme.').gender, 'unisex');
});

test('drops a crossed-out price lower than the price, and fixes auto-generated handles', () => {
  const p = parseProduct(
    product({
      title: 'Lady Million Empire edp 5ml',
      handle: 'sans-titre-4sept-_12-26-00',
      variants: [
        { id: 2, title: 'Default Title', price: '140.00', compare_at_price: '90.00', available: false },
      ],
    }),
    'miniatures',
  );
  assert.equal(p.slug, 'lady-million-empire-edp-5ml');
  assert.equal(p.variants[0].compareAtPriceCents, undefined);
  assert.deepEqual([p.variants[0].label, p.variants[0].sizeMl, p.variants[0].available], ['5 ml', 5, false]);
});

test('buildCatalog assigns types from collections and lists brands once', () => {
  const a = product();
  const catalog = buildCatalog([a], [{ handle: 'miniatures', title: 'Miniatures', description: '' }], {
    miniatures: [a],
  });
  assert.equal(catalog.products[0].type, 'miniature');
  assert.deepEqual(catalog.brands, [{ name: 'Mugler', slug: 'mugler' }]);
  assert.deepEqual(catalog.collections[0].productSlugs, ['alien-mugler-edp']);
});
