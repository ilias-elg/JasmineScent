// The shop's words and settings, discount codes and the messages visitors leave.
import {
  adminListSchema,
  contentInputSchema,
  contentKeySchema,
  couponInputSchema,
  objectIdSchema,
  settingsInputSchema,
} from '@jasmina/shared';
import { z } from 'zod';
import {
  Collection,
  ContactMessage,
  Content,
  Coupon,
  NewsletterSubscriber,
  StoreSettings,
} from '../models/index.js';
import { HttpError } from '../utils/errors.js';

const SAMPLE = '[Exemple à confirmer]';
const PAGE = 25;
const idOf = (req) => objectIdSchema.parse(req.params.id);
const at = (object, path) => path.split('.').reduce((value, key) => value?.[key], object);
/** Comparable form of a stored or submitted value: ids, key order and empty fields do not matter. */
const plain = (value) =>
  JSON.stringify(value ?? '', (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .filter((k) => k !== '_id' && v[k] !== '' && v[k] !== null)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );

const settingsView = (settings) => {
  // Parsing the stored document gives the editor every field, in the shape it sends back.
  const { needsConfirmation = [], ...doc } = settings.toObject({ versionKey: false });
  const text = (v) => ({ fr: v?.fr ?? '', ar: v?.ar ?? '', en: v?.en ?? '' });
  const { contact = {}, social = {}, shipping = {}, payments = {}, announcement = {}, seo = {} } = doc;
  return {
    needsConfirmation,
    settings: {
      languages: [...(doc.languages ?? ['fr'])],
      storeName: doc.storeName,
      contact: {
        email: contact.email ?? '',
        phone: contact.phone ?? '',
        whatsapp: contact.whatsapp ?? '',
        address: text(contact.address),
      },
      social: {
        instagram: social.instagram ?? '',
        facebook: social.facebook ?? '',
        tiktok: social.tiktok ?? '',
      },
      shipping: {
        defaultFeeCents: shipping.defaultFeeCents ?? 0,
        freeThresholdCents: shipping.freeThresholdCents ?? null,
        cityFees: (shipping.cityFees ?? []).map(({ city, feeCents }) => ({ city, feeCents })),
        deliveryEstimate: text(shipping.deliveryEstimate),
      },
      payments: {
        codEnabled: Boolean(payments.codEnabled),
        onlineEnabled: Boolean(payments.onlineEnabled),
      },
      navigation: (doc.navigation ?? []).map((n) => ({ label: text(n.label), href: n.href })),
      announcement: {
        enabled: Boolean(announcement.enabled),
        messages: (announcement.messages ?? []).map(text),
      },
      seo: {
        titleTemplate: seo.titleTemplate ?? '%s',
        defaultTitle: text(seo.defaultTitle),
        defaultDescription: text(seo.defaultDescription),
        ogImage: seo.ogImage ?? '',
        googleVerification: seo.googleVerification ?? '',
        bingVerification: seo.bingVerification ?? '',
        aiCrawlers: (seo.aiCrawlers ?? []).map(({ agent, allow }) => ({ agent, allow })),
      },
    },
  };
};

async function currentSettings() {
  const settings = await StoreSettings.getCurrent();
  if (!settings) throw new HttpError(503, 'not_configured', 'La boutique n’est pas encore configurée');
  return settings;
}

export async function getAdminSettings(_req, res) {
  res.json(settingsView(await currentSettings()));
}

export async function saveSettings(req, res) {
  const input = settingsInputSchema.parse(req.body);
  const settings = await currentSettings();
  const before = settingsView(settings);
  // A sample value stops being flagged once the owner changes it.
  const needsConfirmation = before.needsConfirmation.filter(
    (path) => plain(at(before.settings, path)) === plain(at(input, path)),
  );
  settings.set({ ...input, needsConfirmation });
  await settings.save();
  res.json(settingsView(settings));
}

const contentView = (content) => {
  const text = (v) => ({ fr: v?.fr ?? '', ar: v?.ar ?? '', en: v?.en ?? '' });
  return {
    key: content.key,
    title: text(content.title),
    body: text(content.body),
    published: content.published,
    sections: [...content.sections]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        type: s.type,
        enabled: s.enabled,
        eyebrow: text(s.eyebrow),
        title: text(s.title),
        text: text(s.text),
        ctaLabel: text(s.ctaLabel),
        ctaHref: s.ctaHref ?? '',
        data: s.data ?? {},
      })),
    faq: content.faq.map((f) => ({ question: text(f.question), answer: text(f.answer) })),
    seo: {
      title: text(content.seo?.title),
      description: text(content.seo?.description),
      ogImage: content.seo?.ogImage ?? '',
      noindex: Boolean(content.seo?.noindex),
    },
  };
};

export async function listContent(_req, res) {
  const [pages, collections] = await Promise.all([
    Content.find({}, { key: 1, kind: 1, title: 1, published: 1, isSample: 1 }).sort({ key: 1 }).lean(),
    Collection.find({}, { slug: 1, name: 1 }).sort({ position: 1 }).lean(),
  ]);
  res.json({
    items: pages.map((p) => ({
      key: p.key,
      kind: p.kind,
      // An empty title would leave a link with nothing to click.
      title: p.title?.fr || p.key,
      published: p.published,
      isSample: p.isSample,
    })),
    collections: collections.map((c) => ({ slug: c.slug, name: c.name?.fr ?? c.slug })),
  });
}

export async function getAdminContent(req, res) {
  const content = await Content.findOne({ key: contentKeySchema.parse(req.params.key) }).lean();
  if (!content) throw new HttpError(404, 'content_not_found', 'Page introuvable');
  res.json(contentView(content));
}

/** Saves a page, creating it when the key is new. */
export async function saveContent(req, res) {
  const key = contentKeySchema.parse(req.params.key);
  const input = contentInputSchema.parse(req.body);
  const content =
    (await Content.findOne({ key })) ?? new Content({ key, kind: key.startsWith('page:') ? 'page' : key });
  content.set({
    ...input,
    sections: input.sections.map((section, position) => ({ ...section, position })),
    isSample: JSON.stringify(input).includes(SAMPLE),
  });
  await content.save();
  res.json(contentView(content.toObject()));
}

const couponView = ({ _id, code, type, value, minSubtotalCents, startsAt, endsAt, maxUses, ...c }) => ({
  id: String(_id),
  code,
  type,
  value,
  minSubtotalCents,
  startsAt: startsAt ?? null,
  endsAt: endsAt ?? null,
  maxUses: maxUses ?? null,
  active: c.active,
  usedCount: c.usedCount,
});

export async function listCoupons(_req, res) {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ items: coupons.map(couponView) });
}

export async function createCoupon(req, res) {
  const coupon = await Coupon.create(couponInputSchema.parse(req.body));
  res.status(201).json(couponView(coupon.toObject()));
}

export async function updateCoupon(req, res) {
  const input = couponInputSchema.parse(req.body);
  const coupon = await Coupon.findById(idOf(req));
  if (!coupon) throw new HttpError(404, 'coupon_not_found', 'Code introuvable');
  coupon.set(input);
  await coupon.save();
  res.json(couponView(coupon.toObject()));
}

export async function listMessages(req, res) {
  const { page } = adminListSchema.parse(req.query);
  const [messages, total, subscribers] = await Promise.all([
    ContactMessage.find()
      .sort({ handled: 1, createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    ContactMessage.countDocuments(),
    NewsletterSubscriber.find({}, { email: 1 }).sort({ createdAt: -1 }).limit(5000).lean(),
  ]);
  res.json({
    items: messages.map(({ _id, name, email, phone, message, handled, createdAt }) => ({
      id: String(_id),
      name,
      email,
      phone: phone ?? '',
      message,
      handled,
      createdAt,
    })),
    total,
    page,
    pages: Math.ceil(total / PAGE),
    subscribers: subscribers.map((s) => s.email),
  });
}

export async function patchMessage(req, res) {
  const { handled } = z.strictObject({ handled: z.boolean() }).parse(req.body);
  const message = await ContactMessage.findByIdAndUpdate(idOf(req), { handled });
  if (!message) throw new HttpError(404, 'message_not_found', 'Message introuvable');
  res.status(204).end();
}
