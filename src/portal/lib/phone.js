// Phone helpers: country list, validation and WhatsApp (wa.me) links.
// "min" and "max" are the allowed number of digits AFTER the country code and after
// removing any leading 0 (for example Bangladesh 01711-000000 becomes 1711000000).

export const COUNTRIES = [
  { code: "880", iso: "BD", name: "Bangladesh", flag: "🇧🇩", min: 10, max: 10 },
  { code: "91", iso: "IN", name: "India", flag: "🇮🇳", min: 10, max: 10 },
  { code: "92", iso: "PK", name: "Pakistan", flag: "🇵🇰", min: 10, max: 10 },
  { code: "977", iso: "NP", name: "Nepal", flag: "🇳🇵", min: 10, max: 10 },
  { code: "94", iso: "LK", name: "Sri Lanka", flag: "🇱🇰", min: 9, max: 9 },
  { code: "1", iso: "US", name: "USA / Canada", flag: "🇺🇸", min: 10, max: 10 },
  { code: "44", iso: "GB", name: "United Kingdom", flag: "🇬🇧", min: 10, max: 10 },
  { code: "971", iso: "AE", name: "UAE", flag: "🇦🇪", min: 9, max: 9 },
  { code: "966", iso: "SA", name: "Saudi Arabia", flag: "🇸🇦", min: 9, max: 9 },
  { code: "60", iso: "MY", name: "Malaysia", flag: "🇲🇾", min: 9, max: 10 },
  { code: "65", iso: "SG", name: "Singapore", flag: "🇸🇬", min: 8, max: 8 },
  { code: "63", iso: "PH", name: "Philippines", flag: "🇵🇭", min: 10, max: 10 },
  { code: "61", iso: "AU", name: "Australia", flag: "🇦🇺", min: 9, max: 9 },
];

export const DEFAULT_COUNTRY = "880";

// Returns { ok: true, e164: "+8801711000000", national: "1711000000", countryCode }
// or { ok: false, error: "..." }.
export function normalizePhone(countryCode, input) {
  const country = COUNTRIES.find((c) => c.code === countryCode);
  if (!country) return { ok: false, error: "Choose a country code." };

  const digits = String(input ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 0) return { ok: false, error: "Enter your phone number." };

  if (digits.length < country.min || digits.length > country.max) {
    const need = country.min === country.max ? `${country.min}` : `${country.min}-${country.max}`;
    return {
      ok: false,
      error: `A ${country.name} number needs ${need} digits after +${country.code} (you typed ${digits.length}).`,
    };
  }
  return { ok: true, e164: `+${country.code}${digits}`, national: digits, countryCode: country.code };
}

// https://wa.me/<number> wants the full number with digits only (no + or spaces).
export function waLink(e164, text) {
  const digits = String(e164 ?? "").replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

// "+8801711000000" -> "+880 1711 000000" (for display only)
export function prettyPhone(e164) {
  const country = COUNTRIES.find((c) => String(e164).startsWith(`+${c.code}`));
  if (!country) return e164;
  const rest = String(e164).slice(country.code.length + 1);
  return `+${country.code} ${rest.slice(0, 4)} ${rest.slice(4)}`.trim();
}
