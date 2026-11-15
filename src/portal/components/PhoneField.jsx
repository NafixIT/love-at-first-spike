import { COUNTRIES } from "../lib/phone.js";
import { Field, inputClass } from "./ui.jsx";

// value = { countryCode: "880", national: "01711000000" }
export default function PhoneField({ label = "Phone number", value, onChange, error, hint }) {
  return (
    <Field group label={label} error={error} hint={hint}>
      <div className="flex gap-2">
        <select
          aria-label="Country code"
          value={value.countryCode}
          onChange={(e) => onChange({ ...value, countryCode: e.target.value })}
          className={`${inputClass} !w-[8.5rem] shrink-0`}
        >
          {COUNTRIES.map((c) => (
            <option key={c.iso} value={c.code}>
              {c.flag} +{c.code}
            </option>
          ))}
        </select>
        <input
          type="tel"
          aria-label="Phone number"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="01711 000000"
          value={value.national}
          onChange={(e) => onChange({ ...value, national: e.target.value })}
          className={inputClass}
        />
      </div>
    </Field>
  );
}
