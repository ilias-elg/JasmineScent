import { localeSchema } from '@jasmina/shared';
import { Content, StoreSettings } from '../models/index.js';
import { localizeDeep, resolveSections } from '../services/homePage.js';
import { HttpError } from '../utils/errors.js';
import { localHref, localize } from '../utils/serialize.js';

/** What the storefront needs on every page. Admin-only settings are left out. */
export async function getSettings(req, res) {
  const lang = localeSchema.parse(req.query.lang);
  const [settings, pages] = await Promise.all([
    StoreSettings.getCurrent().lean(),
    Content.find({ kind: { $in: ['page', 'faq'] }, published: true }, { key: 1, title: 1 }).sort({ key: 1 }),
  ]);
  if (!settings) throw new HttpError(503, 'not_configured', 'La boutique n’est pas encore configurée');

  const { contact, social, shipping, payments, announcement, seo } = settings;
  res.json({
    languages: settings.languages?.length ? settings.languages : ['fr'],
    storeName: settings.storeName,
    contact: {
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      whatsapp: contact?.whatsapp ?? '',
      address: localize(contact?.address, lang),
    },
    social: {
      instagram: social?.instagram ?? '',
      facebook: social?.facebook ?? '',
      tiktok: social?.tiktok ?? '',
    },
    navigation: (settings.navigation ?? []).map((n) => ({
      label: localize(n.label, lang),
      href: localHref(n.href, lang),
    })),
    announcements: announcement?.enabled
      ? announcement.messages.map((m) => localize(m, lang)).filter(Boolean)
      : [],
    shipping: {
      defaultFeeCents: shipping?.defaultFeeCents ?? 0,
      freeThresholdCents: shipping?.freeThresholdCents ?? null,
      cityFees: shipping?.cityFees ?? [],
      deliveryEstimate: localize(shipping?.deliveryEstimate, lang),
    },
    payments: { cod: Boolean(payments?.codEnabled), online: Boolean(payments?.onlineEnabled) },
    seo: {
      titleTemplate: seo?.titleTemplate ?? '%s',
      defaultTitle: localize(seo?.defaultTitle, lang),
      defaultDescription: localize(seo?.defaultDescription, lang),
      ogImage: seo?.ogImage ?? null,
      googleVerification: seo?.googleVerification ?? '',
      bingVerification: seo?.bingVerification ?? '',
    },
    pages: pages.map((p) => ({ slug: p.key.replace(/^page:/, ''), title: localize(p.title, lang) })),
  });
}

export async function getContent(req, res) {
  const lang = localeSchema.parse(req.query.lang);
  const content = await Content.findOne({ key: String(req.params.key), published: true });
  if (!content) throw new HttpError(404, 'content_not_found', 'Page introuvable');
  res.json({
    key: content.key,
    title: localize(content.title, lang),
    body: localize(content.body, lang),
    sections: content.sections
      .filter((s) => s.enabled)
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        type: s.type,
        eyebrow: localize(s.eyebrow, lang),
        title: localize(s.title, lang),
        text: localize(s.text, lang),
        ctaLabel: localize(s.ctaLabel, lang),
        ctaHref: s.ctaHref,
        data: localizeDeep(s.data ?? {}, lang),
      })),
    faq: content.faq.map((f) => ({
      question: localize(f.question, lang),
      answer: localize(f.answer, lang),
    })),
    seo: {
      title: localize(content.seo?.title, lang),
      description: localize(content.seo?.description, lang),
      ogImage: content.seo?.ogImage ?? null,
      noindex: Boolean(content.seo?.noindex),
    },
    updatedAt: content.updatedAt,
  });
}

export async function getHome(req, res) {
  const lang = localeSchema.parse(req.query.lang);
  const content = await Content.findOne({ key: 'home', published: true }).lean();
  if (!content) throw new HttpError(404, 'content_not_found', 'Page introuvable');
  res.json({
    sections: await resolveSections(content.sections, lang),
    seo: {
      title: localize(content.seo?.title, lang),
      description: localize(content.seo?.description, lang),
      ogImage: content.seo?.ogImage ?? null,
      noindex: Boolean(content.seo?.noindex),
    },
  });
}
