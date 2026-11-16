import * as sim from "../lib/simulate.js";
import { Button, Card } from "./ui.jsx";

// Demo Mode only: plays matches automatically so you can show a whole tournament quickly.
export default function DemoSimulator({ tournament, onChange }) {
  const remaining = tournament.matches.filter((m) => m.status === "scheduled").length;
  const played = tournament.matches.length - remaining;

  const act = (fn) => {
    fn();
    onChange();
  };

  return (
    <Card className="border-2 border-gold p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-black">🎬 Demo simulator</h2>
        <span className="text-xs font-bold text-court-600">
          {played} of {tournament.matches.length} matches played
        </span>
      </div>
      <p className="mt-1 text-sm text-court-600">
        Plays matches automatically with random scores. Stronger teams win more often, but upsets
        can happen.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={remaining === 0} onClick={() => act(() => sim.simulateNext(tournament.id))}>
          ▶ Simulate next match
        </Button>
        <Button size="sm" variant="gold" disabled={remaining === 0} onClick={() => act(() => sim.simulateAll(tournament.id))}>
          ⏩ Simulate all
        </Button>
        <Button size="sm" variant="light" disabled={played === 0} onClick={() => act(() => sim.clearResults(tournament.id))}>
          ↺ Clear results
        </Button>
      </div>
    </Card>
  );
}