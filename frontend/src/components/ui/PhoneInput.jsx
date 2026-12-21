import { useId, useMemo, useState } from 'react';
import { getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';
import { Field } from './FormField';

// Pakistan first (the default); the rest are common destinations for users of the app.
export const PHONE_COUNTRIES = [
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', example: '3XX XXXXXXX' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', example: '5X XXX XXXX' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', example: '5X XXX XXXX' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦', example: 'XXXX XXXX' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲', example: '9XXX XXXX' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼', example: 'XXXX XXXX' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭', example: 'XXXX XXXX' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', example: '7XXX XXXXXX' },
  { code: 'US', name: 'United States', flag: '🇺🇸', example: 'XXX XXX XXXX' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', example: 'XXX XXX XXXX' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', example: '4XX XXX XXX' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', example: '15X XXXXXXXX' },
  { code: 'TR', name: 'Türkiye', flag: '🇹🇷', example: '5XX XXX XXXX' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', example: '1X XXX XXXX' },
  { code: 'CN', name: 'China', flag: '🇨🇳', example: '1XX XXXX XXXX' },
  { code: 'AF', name: 'Afghanistan', flag: '🇦🇫', example: '7X XXX XXXX' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', example: '1XXX XXXXXX' },
  { code: 'IN', name: 'India', flag: '🇮🇳', example: 'XXXXX XXXXX' },
].map((c) => ({ ...c, dial: `+${getCountryCallingCode(c.code)}` }));

const DEFAULT_COUNTRY = 'PK';

/**
 * Finds the listed country for a parsed number. Some calling codes are shared (e.g. +44 is used by
 * the UK, Guernsey and Jersey), so fall back to the listed country with the same calling code.
 */
function listedCountry(parsed) {
  if (!parsed) return null;
  return (
    PHONE_COUNTRIES.find((c) => c.code === parsed.country) ||
    PHONE_COUNTRIES.find((c) => c.dial === `+${parsed.countryCallingCode}`) ||
    null
  );
}

/** Splits a stored value (E.164 or older free text) into country + national digits. */
function splitValue(value) {
  const parsed = value ? parsePhoneNumberFromString(String(value), DEFAULT_COUNTRY) : null;
  const match = listedCountry(parsed);
  if (match) return { country: match.code, national: parsed.nationalNumber };
  return { country: DEFAULT_COUNTRY, national: String(value || '').replace(/[^\d]/g, '') };
}

/**
 * Returns '' for an empty or valid number, otherwise a user-facing message.
 * `value` is what PhoneInput emits: "+<dial code><digits>".
 */
export function validatePhone(value, { required = false } = {}) {
  if (!value) return required ? 'Phone number is required.' : '';
  if (isValidPhoneNumber(value)) return '';
  const parsed = parsePhoneNumberFromString(value);
  if (parsed?.country === 'PK' || value.startsWith('+92')) {
    return 'Enter a valid Pakistan number: 10 digits after +92, e.g. 300 1234567.';
  }
  return 'Enter a valid phone number for the selected country.';
}

/** Normalises the emitted value to E.164 (+923001234567) for saving. */
export function toE164(value) {
  if (!value) return '';
  return parsePhoneNumberFromString(value)?.number || value;
}

/**
 * Country selector + national number field. Emits "+<code><digits>" through onChange(value).
 * A leading trunk "0" (e.g. 0300...) is accepted and removed, and pasting a full international
 * number (+92 300 ...) selects the right country automatically.
 */
export default function PhoneInput({ label = 'Phone number', value, onChange, error, hint, required, className = '', name = 'phone' }) {
  const id = useId();
  const messageId = `${id}-msg`;
  const initial = useMemo(() => splitValue(value), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [country, setCountry] = useState(initial.country);
  const [national, setNational] = useState(initial.national);
  const current = PHONE_COUNTRIES.find((c) => c.code === country) || PHONE_COUNTRIES[0];

  const emit = (nextCountry, digits) => {
    const dial = PHONE_COUNTRIES.find((c) => c.code === nextCountry).dial;
    onChange(digits ? `${dial}${digits.replace(/^0+/, '')}` : '');
  };

  const onNumber = (e) => {
    let raw = e.target.value;
    if (raw.trim().startsWith('+')) {
      // A full international number was typed or pasted.
      const parsed = parsePhoneNumberFromString(raw.replace(/[^\d+]/g, ''));
      const match = listedCountry(parsed);
      if (match) {
        setCountry(match.code);
        setNational(parsed.nationalNumber);
        emit(match.code, parsed.nationalNumber);
        return;
      }
      raw = raw.replace(current.dial, '');
    }
    // Only digits and common separators are kept; letters are ignored.
    const cleaned = raw.replace(/[^\d\s-]/g, '').slice(0, 18);
    setNational(cleaned);
    emit(country, cleaned.replace(/\D/g, ''));
  };

  const onCountry = (e) => {
    setCountry(e.target.value);
    emit(e.target.value, national.replace(/\D/g, ''));
  };

  const helper =
    hint ||
    (country === 'PK'
      ? 'Pakistan mobile: 10 digits after +92, e.g. 300 1234567 (a leading 0 is removed automatically).'
      : `Enter the number without the country code ${current.dial}.`);

  return (
    <Field label={label} error={error} hint={helper} required={required} className={className} htmlFor={id} messageId={messageId}>
      <div className={`flex rounded-lg border transition-colors focus-within:ring-2 ${error ? 'border-danger-500 focus-within:ring-danger-500/20' : 'border-line focus-within:border-brand-500 focus-within:ring-brand-500/20'}`}>
        <select
          className="h-10 w-[7.5rem] shrink-0 rounded-l-lg border-0 border-r border-line bg-navy-50 pl-2.5 pr-7 text-sm text-ink focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          value={country}
          onChange={onCountry}
          aria-label="Country code"
        >
          {PHONE_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} title={c.name}>
              {c.code} {c.dial} · {c.name}
            </option>
          ))}
        </select>
        <input
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          className="h-10 w-full min-w-0 rounded-r-lg border-0 bg-surface px-3 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder={current.example}
          value={national}
          onChange={onNumber}
          onBlur={() => setNational((n) => n.replace(/^0+/, ''))}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
          required={required}
        />
      </div>
    </Field>
  );
}
