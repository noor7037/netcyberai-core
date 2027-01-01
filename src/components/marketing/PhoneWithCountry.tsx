'use client';

import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { COUNTRY_CODES, OTHER_COUNTRY, type PhoneValue } from '@/lib/leads/contact';

// The phone field of every website lead form (W7-L): a country code before the number, India first. "Other" shows a
// small field for the code. The server turns code and number into the international form, so a local number typed
// with a leading 0 still reaches the founder dialable.
export const EMPTY_PHONE: PhoneValue = { country: '+91', otherCode: '', phone: '' };

export function PhoneWithCountry({
  idPrefix,
  phoneId,
  label = 'WhatsApp number',
  helperText,
  value,
  onChange,
  error,
}: {
  idPrefix: string;
  phoneId: string;
  label?: string;
  helperText?: string;
  value: PhoneValue;
  onChange: (v: PhoneValue) => void;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[7.25rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_minmax(0,1fr)] gap-2">
        <Select id={`${idPrefix}-countryCode`} label="Country code" className="!pl-3 !pr-8 sm:!pl-4" value={value.country} onChange={(e) => onChange({ ...value, country: e.target.value })}>
          {COUNTRY_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.country}
            </option>
          ))}
          <option value={OTHER_COUNTRY}>Other</option>
        </Select>
        <Input
          id={phoneId}
          label={label}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          value={value.phone}
          helperText={helperText}
          error={error}
          onChange={(e) => onChange({ ...value, phone: e.target.value })}
        />
      </div>
      {value.country === OTHER_COUNTRY && (
        <Input
          id={`${idPrefix}-otherCode`}
          label="Your country code"
          inputMode="tel"
          required
          placeholder="+20"
          className="max-w-[10rem]"
          value={value.otherCode}
          onChange={(e) => onChange({ ...value, otherCode: e.target.value })}
        />
      )}
    </div>
  );
}
