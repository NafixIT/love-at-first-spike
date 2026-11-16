import { standings } from "../lib/standings.js";
import { Card } from "./ui.jsx";

// League table. Shows only once at least one match has been completed.
export default function Standings({ tournament }) {
  const done = tournament.matches.filter((m) => m.status === "completed").length;
  if (done === 0) return null;

  const rows = standings(tournament);
  const allDone = done === tournament.matches.length;

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-black uppercase italic text-white">Standings</h2>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-court-900/10 text-left text-xs uppercase tracking-wide text-court-600">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Team</th>
              <th className="px-2 py-2 text-center">P</th>
              <th className="px-2 py-2 text-center">W</th>
              <th className="px-2 py-2 text-center">L</th>
              <th className="px-2 py-2 text-center">Sets</th>
              <th className="px-2 py-2 text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} className="border-b border-court-900/5 last:border-0">
                <td className="px-3 py-2 font-black">{i + 1}</td>
                <td className="px-3 py-2 font-bold">
                  {i === 0 && allDone ? "🏆 " : ""}
                  {r.name}
                </td>
                <td className="px-2 py-2 text-center">{r.played}</td>
                <td className="px-2 py-2 text-center font-bold text-emerald-700">{r.won}</td>
                <td className="px-2 py-2 text-center text-crimson">{r.lost}</td>
                <td className="px-2 py-2 text-center">
                  {r.setsFor}-{r.setsAgainst}
                </td>
                <td className="px-2 py-2 text-center text-court-600">
                  {r.ptsFor}-{r.ptsAgainst}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-xs text-white/60">
        P played, W won, L lost, Sets won-lost, Pts scored-conceded. Ranked by wins, then set
        difference, then point difference.
      </p>
    </div>
  );
}