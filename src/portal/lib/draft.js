// Captain draft: the host picks captains, then the teams take turns drafting players from
// the approved pool. All state lives on the tournament object:
//
//   tournament.teams = [{ id, name, captainId, playerIds: [captainId, ...picked] }]
//   tournament.draft = { status: "live" | "done", snake, order: [teamIndex, ...], picks: [{ teamIndex, userId }] }
//
// "order" is the full list of pick turns (which team picks 1st, 2nd, ...). Everything else
// is derived from it, so undo and resume are simple.
import * as db from "./db.js";

export const MAX_TEAMS = 8;

// A colour per team so the board is easy to read from a distance.
export const TEAM_COLORS = [
  "#ff5a5f",
  "#f5b82e",
  "#38bdf8",
  "#34d399",
  "#a78bfa",
  "#f472b6",
  "#fb923c",
  "#2dd4bf",
];

// Which team picks on each turn. Snake = 1,2,3,3,2,1,1,2,3... (fairer than 1,2,3,1,2,3).
export function pickOrder(teamCount, totalPicks, snake) {
  const order = [];
  for (let i = 0; i < totalPicks; i++) {
    const round = Math.floor(i / teamCount);
    const pos = i % teamCount;
    order.push(snake && round % 2 === 1 ? teamCount - 1 - pos : pos);
  }
  return order;
}

export const approvedIds = (tournamentId) =>
  db
    .listRegistrations(tournamentId)
    .filter((r) => r.status === "approved")
    .map((r) => r.userId);

// Approved players that are not on a team yet.
export function draftPool(tournament) {
  const taken = new Set((tournament.teams ?? []).flatMap((t) => t.playerIds));
  return approvedIds(tournament.id).filter((id) => !taken.has(id));
}

// Index of the team whose turn it is, or null when nobody is on the clock.
export function onTheClock(tournament) {
  const d = tournament.draft;
  if (!d || d.status !== "live") return null;
  return d.order[d.picks.length] ?? null;
}

export function startDraft(tournamentId, { captainIds, names, snake }) {
  const poolSize = approvedIds(tournamentId).length - captainIds.length;
  const teams = captainIds.map((id, i) => ({
    id: `team${i + 1}`,
    name: (names[i] || "").trim() || `Team ${i + 1}`,
    captainId: id,
    playerIds: [id],
  }));
  const draft = {
    status: poolSize > 0 ? "live" : "done",
    snake,
    order: pickOrder(teams.length, poolSize, snake),
    picks: [],
  };
  return db.updateTournament(tournamentId, { teams, draft });
}

export function makePick(tournamentId, userId) {
  const t = db.getTournament(tournamentId);
  const idx = t && onTheClock(t);
  if (idx === null || !draftPool(t).includes(userId)) return t;

  const teams = t.teams.map((team, i) =>
    i === idx ? { ...team, playerIds: [...team.playerIds, userId] } : team,
  );
  const picks = [...t.draft.picks, { teamIndex: idx, userId }];
  const done = picks.length >= t.draft.order.length;
  return db.updateTournament(tournamentId, {
    teams,
    draft: { ...t.draft, picks, status: done ? "done" : "live" },
  });
}

export function undoPick(tournamentId) {
  const t = db.getTournament(tournamentId);
  const last = t?.draft?.picks[t.draft.picks.length - 1];
  if (!last) return t;
  const teams = t.teams.map((team, i) =>
    i === last.teamIndex
      ? {
          ...team,
          playerIds: team.playerIds.filter((id) => id !== last.userId),
        }
      : team,
  );
  return db.updateTournament(tournamentId, {
    teams,
    draft: { ...t.draft, picks: t.draft.picks.slice(0, -1), status: "live" },
  });
}

// Stop before everybody is picked (leftover players stay unassigned).
export function finishDraft(tournamentId) {
  const t = db.getTournament(tournamentId);
  if (!t?.draft) return t;
  return db.updateTournament(tournamentId, {
    draft: {
      ...t.draft,
      status: "done",
      order: t.draft.order.slice(0, t.draft.picks.length),
    },
  });
}

// Pick up again, for example after the host approved more players.
export function resumeDraft(tournamentId) {
  const t = db.getTournament(tournamentId);
  if (!t?.draft) return t;
  const total = t.draft.picks.length + draftPool(t).length;
  if (total === t.draft.picks.length) return t;
  return db.updateTournament(tournamentId, {
    draft: {
      ...t.draft,
      status: "live",
      order: pickOrder(t.teams.length, total, t.draft.snake),
    },
  });
}

export const resetDraft = (tournamentId) =>
  db.updateTournament(tournamentId, { teams: [], draft: null });

// How many players a full team needs.
export const teamSizeNumber = (tournament) =>
  tournament.teamSize === "4v4" ? 4 : 6;
