/**
 * Lebanese phone number normalization & lookup helpers.
 * Converts Arabic-Indic numerals, strips symbols, and extracts the local 7-8 digit core.
 */

export function normalizeLebaneseCore(raw: string): string {
  const ascii = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  let digits = ascii.replace(/\D/g, '');
  if (digits.startsWith('00961')) {
    digits = digits.slice(5);
  } else if (digits.startsWith('961')) {
    digits = digits.slice(3);
  }
  digits = digits.replace(/^0+/, '');
  return digits;
}

/**
 * Validates that a phone number is a valid Lebanese local/mobile number (7 or 8 digits after removing country code and leading zeros).
 */
export function isValidLebanesePhone(raw: string): boolean {
  const core = normalizeLebaneseCore(raw);
  return /^\d{7,8}$/.test(core);
}

/**
 * Canonical storage format for new Lebanese customer accounts: 961 + core digits (e.g. 96181473454, 9613123456).
 */
export function toCanonicalLebanesePhone(raw: string): string {
  const core = normalizeLebaneseCore(raw);
  return `961${core}`;
}

/**
 * Builds all equivalent phone format variants for resilient DB lookup and duplicate prevention.
 */
export function buildPhoneLookupCandidates(raw: string): string[] {
  const trimmed = raw.trim();
  const core = normalizeLebaneseCore(trimmed);
  const candidates = new Set<string>();
  if (trimmed) candidates.add(trimmed);
  if (core) {
    candidates.add(core);
    candidates.add(`0${core}`);
    candidates.add(`961${core}`);
    candidates.add(`+961${core}`);
    candidates.add(`00961${core}`);
  }
  return Array.from(candidates);
}
