// Sample settings and page copy for a fresh install. Everything here is a placeholder that the owner
// edits in the admin. Contact details are left empty on purpose: no number or address is invented.
const SAMPLE = '[Exemple à confirmer]';
const fr = (value) => ({ fr: value });

export const sampleSettings = {
  storeName: 'Jasmina Scent',
  contact: { email: '', phone: '', whatsapp: '' },
  shipping: {
    defaultFeeCents: 3500,
    cityFees: [],
    deliveryEstimate: fr(`${SAMPLE} Livraison en 2 à 4 jours partout au Maroc`),
  },
  payments: { codEnabled: true, onlineEnabled: false },
  navigation: [
    ['Femme', 'parfums-femme'],
    ['Homme', 'parfums-homme'],
    ['Miniatures', 'miniatures'],
    ['Packs', 'packs-pour-femme'],
  ].map(([label, slug]) => ({ label: fr(label), href: `/fr/collections/${slug}` })),
  announcement: {
    enabled: true,
    messages: [fr(`${SAMPLE} Livraison partout au Maroc, paiement à la livraison`)],
  },
  seo: {
    defaultTitle: fr('Jasmina Scent | Décants et miniatures de parfums au Maroc'),
    defaultDescription: fr(`${SAMPLE} Décants et miniatures de parfums, livrés partout au Maroc.`),
    aiCrawlers: ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'].map((agent) => ({
      agent,
      allow: true,
    })),
  },
  needsConfirmation: [
    'contact.email',
    'contact.phone',
    'contact.whatsapp',
    'social',
    'shipping.defaultFeeCents',
    'shipping.deliveryEstimate',
    'announcement.messages',
    'seo.defaultDescription',
  ],
};

const HOME_SECTIONS = [
  ['hero', { title: 'Le parfum, à votre mesure', ctaLabel: 'Découvrir', ctaHref: '/fr/collections' }],
  ['marquee', {}],
  ['collections', { eyebrow: 'N°01', title: 'Collections' }],
  ['featured', { title: 'La sélection' }],
  ['bestsellers', { title: 'Les plus demandés' }],
  ['women', { title: 'Pour elle', data: { collection: 'parfums-femme' } }],
  ['men', { title: 'Pour lui', data: { collection: 'parfums-homme' } }],
  ['families', { title: 'Explorer par famille olfactive' }],
  ['miniatures', { title: 'Miniatures authentiques', data: { collection: 'miniatures' } }],
  ['story', { title: 'Notre maison', text: `${SAMPLE} Racontez ici l’histoire de la boutique.` }],
  ['why_us', { title: 'Pourquoi nous choisir', data: { items: [] } }],
  ['decant_guide', { title: 'Quel format choisir ?', text: `${SAMPLE} Guide des formats 5, 10 et 20 ml.` }],
  // Off until the owner adds real testimonials. None are made up.
  ['testimonials', { title: 'Vos avis', enabled: false, data: { items: [] } }],
  ['newsletter', { title: 'Recevoir les nouveautés' }],
];

const page = (slug, title, published) => ({
  key: `page:${slug}`,
  kind: 'page',
  title: fr(title),
  body: fr(`${SAMPLE} Texte de la page « ${title} » à rédiger.`),
  // Policy pages stay unpublished until the owner writes their own terms.
  published,
  isSample: true,
});

export const sampleContent = [
  {
    key: 'home',
    kind: 'home',
    title: fr('Accueil'),
    published: true,
    isSample: true,
    sections: HOME_SECTIONS.map(([type, { title, text, eyebrow, ctaLabel, ...rest }], position) => ({
      type,
      position,
      ...rest,
      ...(title && { title: fr(title) }),
      ...(text && { text: fr(text) }),
      ...(eyebrow && { eyebrow: fr(eyebrow) }),
      ...(ctaLabel && { ctaLabel: fr(ctaLabel) }),
    })),
  },
  { key: 'faq', kind: 'faq', title: fr('Questions fréquentes'), published: false, isSample: true, faq: [] },
  page('about', 'À propos', true),
  page('contact', 'Contact', true),
  page('shipping', 'Livraison', false),
  page('refunds', 'Retours et remboursements', false),
  page('privacy', 'Confidentialité', false),
  page('terms', 'Conditions générales', false),
];
