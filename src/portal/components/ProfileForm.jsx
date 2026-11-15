import { useState } from "react";
import { EXPERIENCE, POSITIONS } from "../lib/constants.js";
import { normalizePhone, waLink, DEFAULT_COUNTRY } from "../lib/phone.js";
import PhoneField from "./PhoneField.jsx";
import { Button, Chip, Field, LinkButton, inputClass } from "./ui.jsx";

// Collects the player profile. Used on sign-up (step 2) and when editing a profile.
//   initial: an existing profile (or null)
//   defaultPhone: { countryCode, national } to prefill the WhatsApp field
//   onSubmit(profile): called with a valid profile object
export default function ProfileForm({ initial, defaultName = "", defaultPhone, onSubmit, submitLabel = "Save profile", onBack }) {
  const [fullName, setFullName] = useState(initial?.fullName ?? defaultName);
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [jersey, setJersey] = useState(initial?.jerseyNumber ?? "");
  const [phone, setPhone] = useState(
    initial?.whatsapp
      ? { countryCode: initial.whatsapp.countryCode, national: initial.whatsapp.national }
      : defaultPhone ?? { countryCode: DEFAULT_COUNTRY, national: "" }
  );
  const [primary, setPrimary] = useState(initial?.primaryPosition ?? "");
  const [secondary, setSecondary] = useState(initial?.secondaryPositions ?? []);
  const [experience, setExperience] = useState(initial?.experienceLevel ?? "");
  const [notes, setNotes] = useState(initial?.experienceNotes ?? "");
  const [errors, setErrors] = useState({});

  const wa = normalizePhone(phone.countryCode, phone.national);

  const pickPrimary = (id) => {
    setPrimary(id);
    setSecondary((s) => s.filter((x) => x !== id));
  };
  const toggleSecondary = (id) =>
    setSecondary((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!fullName.trim()) next.fullName = "Enter your full name.";
    if (jersey && !/^\d{1,3}$/.test(jersey.trim())) next.jersey = "Use 1 to 3 digits, or leave empty.";
    if (!wa.ok) next.phone = wa.error;
    if (!primary) next.primary = "Choose your main position.";
    if (!experience) next.experience = "Choose your experience level.";
    setErrors(next);
    if (Object.keys(next).length) return;

    onSubmit({
      fullName: fullName.trim(),
      nickname: nickname.trim(),
      jerseyNumber: jersey.trim(),
      whatsapp: { countryCode: wa.countryCode, national: wa.national, e164: wa.e164 },
      primaryPosition: primary,
      secondaryPositions: secondary,
      experienceLevel: experience,
      experienceNotes: notes.trim(),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Full name" error={errors.fullName}>
        <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Tanvir Ahmed" />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Nickname (optional)">
          <input className={inputClass} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={12} placeholder="Tan" />
        </Field>
        <Field label="Jersey no. (optional)" error={errors.jersey}>
          <input className={inputClass} value={jersey} onChange={(e) => setJersey(e.target.value)} inputMode="numeric" maxLength={3} placeholder="7" />
        </Field>
      </div>

      <div>
        <PhoneField label="Active WhatsApp number" value={phone} onChange={setPhone} error={errors.phone} hint="Hosts will message you here." />
        <div className="mt-2">
          <LinkButton
            variant="light"
            href={wa.ok ? waLink(wa.e164, "Test message from Love at First Spike 🏐") : undefined}
            aria-disabled={!wa.ok}
            onClick={(e) => !wa.ok && e.preventDefault()}
            className={!wa.ok ? "opacity-40" : ""}
          >
            Verify / test WhatsApp link
          </LinkButton>
        </div>
      </div>

      <Field group label="Primary position" error={errors.primary}>
        <div className="flex flex-wrap gap-2">
          {POSITIONS.map((p) => (
            <Chip key={p.id} active={primary === p.id} onClick={() => pickPrimary(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field group label="Secondary positions (pick any)">
        <div className="flex flex-wrap gap-2">
          {POSITIONS.filter((p) => p.id !== primary).map((p) => (
            <Chip key={p.id} active={secondary.includes(p.id)} onClick={() => toggleSecondary(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field group label="Previous tournament experience" error={errors.experience}>
        <div className="grid gap-2 sm:grid-cols-2">
          {EXPERIENCE.map((x) => (
            <Chip key={x.id} active={experience === x.id} onClick={() => setExperience(x.id)}>
              {x.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="Notable tournaments / teams (optional)">
        <textarea className={`${inputClass} min-h-20`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} placeholder="e.g. BRAC Inter-University 2025 runner-up" />
      </Field>

      <div className="flex gap-3 pt-2">
        {onBack && (
          <Button variant="light" size="lg" onClick={onBack}>
            Back
          </Button>
        )}
        <Button size="lg" type="submit" className="flex-1">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
