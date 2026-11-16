// League table for a tournament, built from its completed matches.
// Sort order: match wins, then set difference, then point difference.

export function standings(tournament) {
  const rows = new Map();
  const row = (name) => {
    if (!rows.has(name)) {
      rows.set(name, { name, played: 0, won: 0, lost: 0, setsFor: 0, setsAgainst: 0, ptsFor: 0, ptsAgainst: 0 });
    }
    return rows.get(name);
  };

  // Every team shows up, even before it has played.
  (tournament.teams ?? []).forEach((t) => row(t.name));
  tournament.matches.forEach((m) => m.teams.forEach((t) => row(t.name)));

  tournament.matches
    .filter((m) => m.status === "completed" && m.result)
    .forEach((m) => {
      const [a, b] = m.teams;
      const A = row(a.name);
      const B = row(b.name);
      const { winner, sets, setScores } = m.result;

      A.played += 1;
      B.played += 1;
      (winner === 0 ? A : B).won += 1;
      (winner === 0 ? B : A).lost += 1;
      A.setsFor += sets[0];
      A.setsAgainst += sets[1];
      B.setsFor += sets[1];
      B.setsAgainst += sets[0];
      setScores.forEach(([x, y]) => {
        A.ptsFor += x;
        A.ptsAgainst += y;
        B.ptsFor += y;
        B.ptsAgainst += x;
      });
    });

  return [...rows.values()].sort(
    (p, q) =>
      q.won - p.won ||
      q.setsFor - q.setsAgainst - (p.setsFor - p.setsAgainst) ||
      q.ptsFor - q.ptsAgainst - (p.ptsFor - p.ptsAgainst) ||
      p.name.localeCompare(q.name),
  );
}