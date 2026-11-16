// Demo simulator: plays tournament matches automatically with believable random scores.
// Stronger teams (more experienced players) win more often, but upsets can happen.
import * as db from "./db.js";

const EXPERIENCE_POINTS = { beginner: 1, club: 2, regional: 3, semipro: 4 };

function teamStrength(team, profiles) {
  const ids = team.playerIds.filter((id) => profiles[id]);
  if (ids.length === 0) return 2;
  const total = ids.reduce((sum, id) => sum + (EXPERIENCE_POINTS[profiles[id].experienceLevel] ?? 2), 0);
  return total / ids.length;
}

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// One set. Winner reaches `target` with a 2 point lead, so a close set ends 26-24 and so on.
function setScore(winnerIsA, target) {
  const close = Math.random() < 0.3;
  const loser = close ? randInt(target - 2, target - 1) : randInt(Math.round(target * 0.4), target - 3);
  const winner = close && loser >= target - 1 ? loser + 2 : target;
  return winnerIsA ? [winner, loser] : [loser, winner];
}

// Returns { winner: 0 | 1, sets: [a, b], setScores: [[a, b], ...] }
export function simulateResult(tournament, match, profiles) {
  const bestOf = tournament.rules?.bestOf ?? 3;
  const need = Math.ceil(bestOf / 2);
  const [sa, sb] = match.teams.map((t) => teamStrength(t, profiles));

  // Keep upsets possible: squeeze the win chance toward 50%.
  const p = Math.min(0.8, Math.max(0.2, 0.5 + (sa / (sa + sb) - 0.5) * 0.9));

  const sets = [0, 0];
  const setScores = [];
  while (sets[0] < need && sets[1] < need) {
    const deciding = bestOf > 1 && sets[0] + sets[1] === bestOf - 1;
    const aWins = Math.random() < p;
    setScores.push(setScore(aWins, deciding ? 15 : 25));
    sets[aWins ? 0 : 1] += 1;
  }
  return { winner: sets[0] > sets[1] ? 0 : 1, sets, setScores };
}

function save(tournamentId, matchId, result) {
  const t = db.getTournament(tournamentId);
  if (!t) return null;
  return db.updateTournament(tournamentId, {
    matches: t.matches.map((m) =>
      m.id === matchId ? { ...m, status: result ? "completed" : "scheduled", result } : m,
    ),
  });
}

// Plays the next scheduled match. Returns true if there was one to play.
export function simulateNext(tournamentId) {
  const t = db.getTournament(tournamentId);
  const next = t?.matches.find((m) => m.status === "scheduled");
  if (!next) return false;
  save(tournamentId, next.id, simulateResult(t, next, db.profilesById()));
  return true;
}

export function simulateAll(tournamentId) {
  while (simulateNext(tournamentId)) {
    /* keep going until no scheduled match is left */
  }
}

export function clearResults(tournamentId) {
  const t = db.getTournament(tournamentId);
  if (!t) return;
  db.updateTournament(tournamentId, {
    matches: t.matches.map((m) => ({ ...m, status: "scheduled", result: null })),
  });
}