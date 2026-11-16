import { useState } from "react";
import { Button, Chip, Field, Modal, inputClass } from "./ui.jsx";

// Builds a match from two teams. Players come from the tournament's approved players;
// "guests" fill the gaps (a jersey number or name, separated by commas).
export default function AddMatchModal({
  approved,
  draftedTeams = [],
  nextNumber,
  onClose,
  onAdd,
}) {
  const [round, setRound] = useState(`Match ${nextNumber}`);
  const [teams, setTeams] = useState([
    { name: "Team Coral", playerIds: [], guests: "" },
    { name: "Team Navy", playerIds: [], guests: "" },
  ]);
  const [error, setError] = useState("");

  const setTeam = (i, patch) =>
    setTeams((ts) => ts.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const toggle = (i, userId) => {
    setTeams((ts) =>
      ts.map((t, idx) => {
        if (idx === i) {
          const has = t.playerIds.includes(userId);
          return {
            ...t,
            playerIds: has
              ? t.playerIds.filter((x) => x !== userId)
              : [...t.playerIds, userId],
          };
        }
        return { ...t, playerIds: t.playerIds.filter((x) => x !== userId) }; // one team per player
      }),
    );
  };

  // Copy a drafted team (name and players) into one of the two slots.
  const applyDraftedTeam = (i, teamId) => {
    const dt = draftedTeams.find((x) => x.id === teamId);
    if (!dt) return;
    setTeams((ts) =>
      ts.map((t, idx) =>
        idx === i
          ? { ...t, name: dt.name, playerIds: [...dt.playerIds] }
          : {
              ...t,
              playerIds: t.playerIds.filter((x) => !dt.playerIds.includes(x)),
            },
      ),
    );
  };

  const submit = (e) => {
    e.preventDefault();
    if (teams.some((t) => !t.name.trim()))
      return setError("Both teams need a name.");
    if (
      teams[0].name.trim().toLowerCase() === teams[1].name.trim().toLowerCase()
    )
      return setError("The teams need different names.");
    const built = teams.map((t) => ({
      name: t.name.trim(),
      playerIds: t.playerIds,
      guests: t.guests
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean),
    }));
    if (built.some((t) => t.playerIds.length + t.guests.length === 0))
      return setError("Each team needs at least one player.");
    onAdd({ round: round.trim(), teams: built });
  };

  return (
    <Modal title="Schedule a match" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Match label">
          <input
            className={inputClass}
            value={round}
            onChange={(e) => setRound(e.target.value)}
            maxLength={30}
          />
        </Field>

        {teams.map((team, i) => (
          <div
            key={i}
            className="space-y-3 rounded-2xl border border-court-900/10 p-3"
          >
            {draftedTeams.length > 0 && (
              <Field label="Use a drafted team (optional)">
                <select
                  className={inputClass}
                  value=""
                  onChange={(e) => applyDraftedTeam(i, e.target.value)}
                >
                  <option value="">Choose a team…</option>
                  {draftedTeams.map((dt) => (
                    <option key={dt.id} value={dt.id}>
                      {dt.name} ({dt.playerIds.length} players)
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label={`Team ${i + 1} name`}>
              <input
                className={inputClass}
                value={team.name}
                onChange={(e) => setTeam(i, { name: e.target.value })}
                maxLength={20}
              />
            </Field>
            <Field group label="Approved players">
              {approved.length === 0 ? (
                <p className="text-sm text-court-600">
                  No approved players yet. Approve some in the pool, or use
                  guests below.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {approved.map(({ userId, label }) => (
                    <Chip
                      key={userId}
                      active={team.playerIds.includes(userId)}
                      onClick={() => toggle(i, userId)}
                    >
                      {label}
                    </Chip>
                  ))}
                </div>
              )}
            </Field>
            <Field
              label="Guests / extra players (optional)"
              hint="Jersey numbers or names, separated by commas."
            >
              <input
                className={inputClass}
                value={team.guests}
                onChange={(e) => setTeam(i, { guests: e.target.value })}
                placeholder="e.g. 14, 18, Arif"
              />
            </Field>
          </div>
        ))}

        {error && (
          <p className="rounded-lg bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full">
          Add match
        </Button>
      </form>
    </Modal>
  );
}
