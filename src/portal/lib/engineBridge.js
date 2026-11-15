// Turns a tournament match (teams made of registered players and guests) into a
// ready-to-use match for the existing match engine (src/matchEngine.js).
import { createMatch } from "../../matchEngine.js";

const MAX_LABEL = 12; // must match MAX_LABEL in matchEngine.js

const clean = (s) => String(s ?? "").replace(/,/g, " ").trim();

// The engine identifies a player by a jersey number or a short name. It must be unique
// within a team, at most 12 characters and must not contain commas.
function labelFor(profile, taken) {
  const first = clean(profile.fullName).split(/\s+/)[0] || "Player";
  const candidates = [
    clean(profile.jerseyNumber),
    clean(profile.nickname),
    first,
    clean(profile.fullName),
  ]
    .map((c) => c.slice(0, MAX_LABEL))
    .filter(Boolean);

  for (const c of candidates) if (!taken.has(c.toLowerCase())) return c;

  const base = (candidates[0] || "P").slice(0, MAX_LABEL - 2);
  for (let n = 2; n < 100; n++) {
    const c = `${base}-${n}`;
    if (!taken.has(c.toLowerCase())) return c;
  }
  return base;
}

export function teamLabels(team, profilesById) {
  const taken = new Set();
  const out = [];
  const add = (label) => {
    taken.add(label.toLowerCase());
    out.push(label);
  };
  for (const id of team.playerIds || []) {
    const profile = profilesById[id];
    if (profile) add(labelFor(profile, taken));
  }
  for (const g of team.guests || []) {
    const guest = clean(g).slice(0, MAX_LABEL);
    if (guest && !taken.has(guest.toLowerCase())) add(guest);
  }
  return out;
}

// Returns a fresh engine state: team names and rosters filled in, ready for the setup page.
export function buildEngineMatch(tournament, match, profilesById) {
  const labels = match.teams.map((t) => teamLabels(t, profilesById));
  const empty = () => ["", "", "", "", "", ""];
  return createMatch({
    rules: { bestOf: tournament.rules?.bestOf ?? 3 },
    names: match.teams.map((t) => t.name),
    setup: {
      rosterText: labels.map((l) => l.join(", ")),
      court: [empty(), empty()],
      libero: ["", ""],
    },
  });
}

// Which engine matches can the engine run? It always puts six players on court.
export function canLaunch(tournament, match, profilesById) {
  if (tournament.teamSize !== "6v6") {
    return { ok: false, reason: "The match engine supports 6v6 only for now." };
  }
  const short = match.teams.findIndex((t) => teamLabels(t, profilesById).length < 6);
  if (short !== -1) {
    return { ok: false, reason: `${match.teams[short].name} needs at least 6 players (add guests if needed).` };
  }
  return { ok: true };
}
