// Products whose main photo has been cut out from its white backdrop (files in /public/cutouts).
const SLUGS = new Set([
  'alien-goddess',
  'alien-mugler-edp',
  'aqua-allegoria-florabloom-forte-edp',
  'balas-rose',
  'burberry-goddess',
  'burberry-her-edp',
  'chanel-n-5',
  'good-girl-blush-elixir-eau-de-parfum-carolina-herrera',
  'la-vie-est-belle-elixir',
  'lancome-idole-power-leau-de-parfum-intense',
  'le-male-le-parfum-jean-paul-gaultier',
  'miniature-prada-paradoxe-sweet-chemistry-7ml',
  'miss-dior-blooming-bouquet-edt5ml-parfum-20ml-lait-corps',
  'pack-1',
  'pack-2',
  'pack-3',
  'pack-4',
  'paco-rabanne-olympea-eau-de-parfum',
  'prada',
]);

export const cutoutImage = (product) =>
  SLUGS.has(product.slug)
    ? { url: `/cutouts/${product.slug}.webp`, alt: product.name, width: 800, height: 1000 }
    : null;
