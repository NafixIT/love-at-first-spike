import { experienceShort, positionLabel, positionShort } from "../lib/constants.js";
import { prettyPhone, waLink } from "../lib/phone.js";
import { LinkButton, Tag } from "./ui.jsx";

// A player's card. `compact` is used in the host's player pool; the full version is the
// player's own "My player card".
export default function PlayerCard({ profile, compact = false, waText, children, status }) {
  if (!profile) return null;
  const initials = profile.fullName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className={`overflow-hidden rounded-2xl bg-white text-court-900 shadow-xl shadow-black/20 ${compact ? "" : "ring-4 ring-gold"}`}>
      <div className="flex items-center gap-3 bg-gradient-to-r from-court-800 to-court-700 p-4 text-white">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold text-xl font-black text-court-900">
          {profile.jerseyNumber || initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-black leading-tight">{profile.fullName}</div>
          <div className="truncate text-sm text-white/70">
            {profile.nickname ? `“${profile.nickname}”` : "No nickname"}
            {profile.jerseyNumber ? ` · #${profile.jerseyNumber}` : ""}
          </div>
        </div>
        {status && <div className="shrink-0 rounded-lg bg-white p-0.5">{status}</div>}
      </div>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          <Tag tone="coral">{positionLabel(profile.primaryPosition)}</Tag>
          {profile.secondaryPositions.map((p) => (
            <Tag key={p} tone="navy">{positionShort(p)}</Tag>
          ))}
          <Tag tone="gold">{experienceShort(profile.experienceLevel)}</Tag>
        </div>

        {!compact && profile.experienceNotes && <p className="text-sm text-court-700">{profile.experienceNotes}</p>}
        {compact && profile.experienceNotes && <p className="line-clamp-2 text-xs text-court-600">{profile.experienceNotes}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={waLink(profile.whatsapp.e164, waText)} title="Open WhatsApp chat">
            💬 WhatsApp
          </LinkButton>
          <span className="text-xs text-court-600">{prettyPhone(profile.whatsapp.e164)}</span>
        </div>
        {children}
      </div>
    </div>
  );
}
