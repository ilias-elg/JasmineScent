const freeze = (values) => Object.freeze([...values]);

export const LOCALES = freeze(['fr', 'ar', 'en']);
export const DEFAULT_LOCALE = 'fr';
export const CURRENCY = 'MAD';

export const USER_ROLES = freeze(['customer', 'admin']);
export const GENDERS = freeze(['women', 'men', 'unisex']);
export const PRODUCT_TYPES = freeze(['decant', 'miniature', 'full_bottle', 'pack', 'body_care']);
export const FAMILY_KEYS = freeze([
  'floral',
  'oriental',
  'woody',
  'fresh',
  'gourmand',
  'fruity',
  'chypre',
  'aromatic',
  'spicy',
  'musky',
]);
export const CONCENTRATIONS = freeze(['edt', 'edp', 'parfum', 'elixir']);

export const ORDER_STATUSES = freeze([
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
]);
/** Which status an order may move to next. Cancelled and returned are final. */
export const ORDER_TRANSITIONS = Object.freeze({
  pending: freeze(['confirmed', 'cancelled']),
  confirmed: freeze(['preparing', 'cancelled']),
  preparing: freeze(['shipped', 'cancelled']),
  shipped: freeze(['delivered', 'returned']),
  delivered: freeze(['returned']),
  cancelled: freeze([]),
  returned: freeze([]),
});
export const PAYMENT_METHODS = freeze(['cod', 'online']);
export const PAYMENT_STATUSES = freeze(['unpaid', 'pending', 'paid', 'failed', 'refunded']);
export const COUPON_TYPES = freeze(['percent', 'fixed']);

/** The homepage sections, in default display order. Their content lives in the CMS. */
export const HOME_SECTION_TYPES = freeze([
  'hero',
  'marquee',
  'collections',
  'featured',
  'bestsellers',
  'women',
  'men',
  'families',
  'miniatures',
  'story',
  'why_us',
  'decant_guide',
  'testimonials',
  'faq',
  'newsletter',
]);

export const PRODUCT_SORTS = freeze([
  'featured',
  'bestsellers',
  'newest',
  'price_asc',
  'price_desc',
  'name',
  'relevance',
]);
