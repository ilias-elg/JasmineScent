// All amounts are stored as integer centimes to avoid floating point errors.

/** "120.00" | 120 (dirhams) -> 12000 (centimes). Returns null for empty input. */
export function toCents(amount) {
  if (amount === null || amount === undefined || amount === '') return null;
  const value = typeof amount === 'string' ? Number(amount.replace(',', '.')) : amount;
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`Invalid amount: ${amount}`);
  return Math.round(value * 100);
}

/** 125050 -> "1 250,50 DH" (fr). Whole amounts drop the decimals: 12000 -> "120 DH". */
export function formatMAD(cents) {
  if (!Number.isInteger(cents)) throw new RangeError(`Amount must be integer centimes: ${cents}`);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = String(Math.trunc(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const rest = abs % 100;
  return `${sign}${whole}${rest ? `,${String(rest).padStart(2, '0')}` : ''} DH`;
}
