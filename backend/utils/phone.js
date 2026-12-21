const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

const DEFAULT_COUNTRY = 'PK';

/**
 * Normalises a phone number to E.164 (e.g. "03001234567", "300 1234567" or "+92 300 1234567"
 * all become "+923001234567"). National numbers without a "+" are read as Pakistani.
 * Returns null when the value is not a valid number for its country.
 */
function normalizePhone(value, country = DEFAULT_COUNTRY) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/[A-Za-z]/.test(raw)) return null;
  const parsed = parsePhoneNumberFromString(raw, raw.startsWith('+') ? undefined : country);
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}

module.exports = { normalizePhone, DEFAULT_COUNTRY };
