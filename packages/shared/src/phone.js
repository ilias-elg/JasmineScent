// Moroccan numbers: national 0[5-7]XXXXXXXX, international +212[5-7]XXXXXXXX.
const NATIONAL = /^(?:\+212|00212|212|0)([5-7]\d{8})$/;

/** Returns the number as +212XXXXXXXXX, or null when it is not a valid Moroccan number. */
export function normalizeMoroccanPhone(input) {
  if (typeof input !== 'string') return null;
  // Accept spaces, dots, dashes, brackets and the common "+212 (0)6..." spelling.
  const compact = input.replace(/\(0\)/, '').replace(/[\s.\-()]/g, '');
  const match = compact.match(NATIONAL);
  return match ? `+212${match[1]}` : null;
}

export const isMoroccanPhone = (input) => normalizeMoroccanPhone(input) !== null;
