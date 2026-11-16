import DashboardHero from "../components/DashBoardHero.jsx";
import { useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import * as db from "../lib/db.js";
import { experienceLabel, positionLabel } from "../lib/constants.js";
import { prettyPhone } from "../lib/phone.js";
import PlayerCard from "../components/PlayerCard.jsx";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  Tag,
  inputClass,
} from "../components/ui.jsx";

const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const TABS = [
  ["open", "Tournaments"],
  ["card", "My card"],
  ["matches", "My matches"],
];

export default function PlayerView({ onEditProfile }) {
  const [tab, setTab] = useState("open");

  return (
    <section className="space-y-5">
      <DashboardHero role="player" />

      <div className="grid grid-cols-3 rounded-2xl bg-white/10 p-1">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-xl py-2.5 text-sm font-black uppercase tracking-wide transition ${tab === id ? "bg-gold text-court-900" : "text-white/70 hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "open" && <OpenTournaments />}
      {tab === "card" && <MyCard onEditProfile={onEditProfile} />}
      {tab === "matches" && <MyMatches />}
    </section>
  );
}

function OpenTournaments() {
  const { user, profile, refresh } = useAuth();
  const [registering, setRegistering] = useState(null);
  const tournaments = db
    .listTournaments()
    .filter((t) => t.status === "open" || db.getRegistration(t.id, user.id));
  const hostOf = (t) => db.getUser(t.hostId)?.displayName ?? "Host";

  return (
    <div className="space-y-3">
      {tournaments.length === 0 && (
        <EmptyState title="No open tournaments">Check back soon.</EmptyState>
      )}
      {tournaments.map((t) => {
        const reg = db.getRegistration(t.id, user.id);
        const myTeam = (t.teams ?? []).find((tm) =>
          tm.playerIds.includes(user.id),
        );
        return (
          <Card key={t.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-lg font-black leading-tight">{t.name}</div>
                <div className="text-sm text-court-600">
                  {fmtDate(t.date)} · hosted by {hostOf(t)}
                </div>
              </div>
              {reg && (
                <Tag
                  tone={
                    reg.status === "approved"
                      ? "green"
                      : reg.status === "pending"
                        ? "gold"
                        : "gray"
                  }
                >
                  {reg.status}
                </Tag>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {myTeam && <Tag tone="coral">Your team: {myTeam.name}</Tag>}
              <Tag>{t.format}</Tag>
              <Tag>{t.teamSize}</Tag>
              {t.entryFee && <Tag tone="gold">{t.entryFee}</Tag>}
            </div>
            {t.notes && (
              <p className="mt-3 text-sm text-court-700">{t.notes}</p>
            )}
            <div className="mt-4">
              {reg ? (
                <Button
                  variant="light"
                  size="sm"
                  onClick={() => {
                    db.withdrawRegistration(reg.id);
                    refresh();
                  }}
                >
                  Withdraw registration
                </Button>
              ) : (
                <Button onClick={() => setRegistering(t)} disabled={!profile}>
                  Register with my profile
                </Button>
              )}
            </div>
          </Card>
        );
      })}

      {registering && (
        <RegisterModal
          tournament={registering}
          profile={profile}
          onClose={() => setRegistering(null)}
          onConfirm={(note) => {
            db.registerForTournament(registering.id, user.id, note);
            setRegistering(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

// The profile details are filled in automatically; the player only confirms.
function RegisterModal({ tournament, profile, onClose, onConfirm }) {
  const [note, setNote] = useState("");
  const secondary = profile.secondaryPositions.map(positionLabel).join(", ");
  const rows = [
    ["Name", profile.fullName],
    ["WhatsApp", prettyPhone(profile.whatsapp.e164)],
    ["Main position", positionLabel(profile.primaryPosition)],
    ["Also plays", secondary || "None"],
    ["Experience", experienceLabel(profile.experienceLevel)],
  ];
  return (
    <Modal title={`Register: ${tournament.name}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-court-600">
          The host will see these details from your profile.
        </p>
        <dl className="divide-y divide-court-900/10 rounded-xl bg-chalk px-3">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-2 text-sm">
              <dt className="font-bold text-court-600">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <Field label="Message to the host (optional)">
          <textarea
            className={`${inputClass} min-h-16`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={120}
            placeholder="e.g. I can only play in the morning"
          />
        </Field>
        <Button size="lg" className="w-full" onClick={() => onConfirm(note)}>
          Confirm registration
        </Button>
      </div>
    </Modal>
  );
}

function MyCard({ onEditProfile }) {
  const { profile } = useAuth();
  if (!profile) return <EmptyState title="No player profile yet" />;
  return (
    <div className="space-y-3">
      <PlayerCard
        profile={profile}
        waText="Test message from Love at First Spike 🏐"
      />
      <Button variant="ghost" className="w-full" onClick={onEditProfile}>
        Edit my profile
      </Button>
    </div>
  );
}

function MyMatches() {
  const { user } = useAuth();
  const profiles = db.profilesById();
  const mine = [];
  for (const t of db.listTournaments()) {
    for (const m of t.matches) {
      const idx = m.teams.findIndex((team) => team.playerIds.includes(user.id));
      if (idx !== -1) mine.push({ t, m, idx });
    }
  }
  mine.sort((a, b) =>
    a.m.status === b.m.status
      ? a.t.date.localeCompare(b.t.date)
      : a.m.status === "scheduled"
        ? -1
        : 1,
  );

  if (mine.length === 0)
    return (
      <EmptyState emoji="📅" title="No matches yet">
        Once a host puts you in a team, your matches show up here.
      </EmptyState>
    );

  return (
    <div className="space-y-3">
      {mine.map(({ t, m, idx }) => {
        const done = m.status === "completed";
        const won = done && m.result.winner === idx;
        return (
          <Card key={m.id} className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-court-600">
                {t.name} · {fmtDate(t.date)}
              </span>
              <Tag tone={done ? (won ? "green" : "gray") : "gold"}>
                {done ? (won ? "Won" : "Lost") : "Upcoming"}
              </Tag>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-lg font-black">
              <span className={idx === 0 ? "text-crimson" : ""}>
                {m.teams[0].name}
              </span>
              <span className="text-sm italic text-court-600">
                {done ? `${m.result.sets[0]} – ${m.result.sets[1]}` : "vs"}
              </span>
              <span className={idx === 1 ? "text-crimson" : ""}>
                {m.teams[1].name}
              </span>
            </div>
            <div className="mt-1 text-xs text-court-600">
              Your team:{" "}
              {m.teams[idx].playerIds
                .map((id) => profiles[id]?.nickname || profiles[id]?.fullName)
                .filter(Boolean)
                .join(", ")}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
