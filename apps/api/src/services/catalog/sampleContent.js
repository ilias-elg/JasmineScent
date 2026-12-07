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

const note = (text) => fr(`${SAMPLE} ${text}`);

// The order of the chapters, and every word in them, is edited in the admin.
const HOME_SECTIONS = [
  [
    'hero',
    {
      // The non-breaking space keeps "à" from ending a line.
      title: 'Le parfum, à votre mesure',
      eyebrow: 'N°01',
      text: `${SAMPLE} Des formats choisis pour essayer avant d’adopter.`,
      ctaLabel: 'Feuilleter la collection',
      ctaHref: '/fr/collections',
      data: { collection: 'miniatures', season: fr('Hiver 2026'), caption: fr('Le numéro des miniatures') },
    },
  ],
  ['marquee', {}],
  ['featured', { title: 'La sélection', text: `${SAMPLE} Un mot de la maison sur les flacons du moment.` }],
  ['bestsellers', { title: 'Les plus demandés' }],
  ['families', { title: 'Explorer par famille olfactive' }],
  [
    'story',
    {
      title: 'Notre maison',
      text: `${SAMPLE} Racontez ici l’histoire de la boutique en une phrase qui se retient.`,
      data: { collection: 'packs-pour-femme' },
    },
  ],
  [
    'women',
    {
      title: 'Pour elle',
      text: `${SAMPLE} Présentez ici le vestiaire féminin.`,
      data: { collection: 'parfums-femme' },
    },
  ],
  [
    'decant_guide',
    {
      title: 'Quel format choisir ?',
      data: {
        items: [
          { size: '5 ml', title: fr('Découvrir'), text: note('Pour essayer un parfum sur plusieurs jours.') },
          { size: '10 ml', title: fr('Adopter'), text: note('Pour le porter au quotidien un moment.') },
          { size: '20 ml', title: fr('Garder'), text: note('Pour le parfum que l’on ne quitte plus.') },
        ],
      },
    },
  ],
  [
    'men',
    {
      title: 'Pour lui',
      text: `${SAMPLE} Présentez ici le vestiaire masculin.`,
      data: { collection: 'parfums-homme' },
    },
  ],
  ['miniatures', { title: 'En miniature', data: { collection: 'miniatures' } }],
  ['collections', { title: 'Le sommaire' }],
  [
    'why_us',
    {
      title: 'Pourquoi nous choisir',
      data: {
        items: [
          { title: fr('Essayer d’abord'), text: note('Un petit format avant le grand flacon.') },
          { title: fr('Payer à la livraison'), text: note('Vous réglez à la réception de la commande.') },
          { title: fr('Être conseillé'), text: note('Décrivez ici votre accompagnement.') },
        ],
      },
    },
  ],
  // Off until the owner adds real testimonials. None are made up.
  ['testimonials', { title: 'Vos avis', enabled: false, data: { items: [] } }],
  [
    'faq',
    {
      title: 'Questions fréquentes',
      data: {
        items: [
          {
            question: fr('Qu’est-ce qu’un décant ?'),
            answer: note('Une petite quantité de parfum transvasée du flacon d’origine.'),
          },
          { question: fr('Comment payer ?'), answer: note('En espèces, à la livraison.') },
          { question: fr('Quels sont les délais ?'), answer: note('Indiquez ici vos délais par ville.') },
        ],
      },
    },
  ],
  ['newsletter', { title: 'Recevoir le prochain numéro' }],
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
