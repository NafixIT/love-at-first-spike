import { useState } from "react";
import { POSITIONS, experienceLabel, positionShort } from "../lib/constants.js";
import * as draft from "../lib/draft.js";
import PlayerCard from "./PlayerCard.jsx";
import { Button, Card, Chip, EmptyState, Tag, inputClass } from "./ui.jsx";

const EXPERIENCE_RANK = { semipro: 0, regional: 1, club: 2, beginner: 3 };

// Captain draft screen. The host runs it on behalf of the captains: pick captains, then tap
// "Draft" for whichever team is on the clock.
export default function TeamDraft({ tournament, profiles, onClose, onChange }) {
  const label = (id) =>
    profiles[id]?.nickname || profiles[id]?.fullName || "Player";

  return (
    <section className="space-y-5">
      <button
        type="button"
        onClick={onClose}
        className="text-sm font-bold text-white/70 hover:text-white"
      >
        ← Back to {tournament.name}
      </button>
      <h1 className="text-2xl font-black uppercase italic text-white">
        {tournament.draft ? "Team draft" : "Build teams"}
      </h1>

      {tournament.draft ? (
        <DraftBoard
          tournament={tournament}
          profiles={profiles}
          label={label}
          onChange={onChange}
        />
      ) : (
        <DraftSetup
          tournament={tournament}
          profiles={profiles}
          label={label}
          onChange={onChange}
        />
      )}
    </section>
  );
}

// ---------------------------------------------------------------- step 1: captains

function DraftSetup({ tournament, profiles, label, onChange }) {
  const [captainIds, setCaptainIds] = useState([]);
  const [names, setNames] = useState({});
  const [snake, setSnake] = useState(true);
  const [error, setError] = useState("");

  const candidates = draft
    .approvedIds(tournament.id)
    .filter((id) => profiles[id]);
  const maxCaptains = Math.min(draft.MAX_TEAMS, candidates.length - 1);

  const toggle = (id) => {
    setError("");
    if (captainIds.includes(id)) {
      setCaptainIds(captainIds.filter((x) => x !== id));
    } else if (captainIds.length < maxCaptains) {
      setCaptainIds([...captainIds, id]);
      setNames((n) => (n[id] ? n : { ...n, [id]: `Team ${label(id)}` }));
    }
  };

  const move = (i, dir) => {
    const next = [...captainIds];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setCaptainIds(next);
  };

  const shuffle = () => {
    const next = [...captainIds];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setCaptainIds(next);
  };

  const start = () => {
    if (captainIds.length < 2) return setError("Pick at least 2 captains.");
    const teamNames = captainIds.map((id) => (names[id] || "").trim());
    const lower = teamNames.map((n) => n.toLowerCase()).filter(Boolean);
    if (new Set(lower).size !== lower.length)
      return setError("Each team needs a different name.");
    draft.startDraft(tournament.id, { captainIds, names: teamNames, snake });
    onChange();
  };

  if (candidates.length < 3) {
    return (
      <EmptyState emoji="👥" title="Not enough approved players">
        Approve at least 3 players in the player pool, then come back to draft
        teams.
      </EmptyState>
    );
  }

  const poolSize = candidates.length - captainIds.length;

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <h2 className="text-lg font-black">1. Choose the captains</h2>
        <p className="mb-3 text-sm text-court-600">
          Tap players to make them captains (2 to {maxCaptains}). The order you
          pick them in is the draft order.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {candidates.map((id) => {
            const idx = captainIds.indexOf(id);
            const on = idx !== -1;
            const p = profiles[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggle(id)}
                className={`flex items-center gap-3 rounded-xl border-2 p-2.5 text-left transition ${
                  on
                    ? "border-coral bg-coral/10"
                    : "border-court-900/10 bg-chalk hover:border-coral/50"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-black ${
                    on ? "bg-coral text-white" : "bg-gold text-court-900"
                  }`}
                >
                  {on ? idx + 1 : p.jerseyNumber || "·"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.fullName}</span>
                  <span className="block truncate text-xs text-court-600">
                    {positionShort(p.primaryPosition)} ·{" "}
                    {experienceLabel(p.experienceLevel)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {captainIds.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black">
              2. Name the teams and set the order
            </h2>
            <Button
              size="sm"
              variant="light"
              onClick={shuffle}
              disabled={captainIds.length < 2}
            >
              🎲 Shuffle order
            </Button>
          </div>
          <div className="mt-3 space-y-2">
            {captainIds.map((id, i) => (
              <div key={id} className="flex items-center gap-2">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-black text-court-900"
                  style={{ background: draft.TEAM_COLORS[i] }}
                >
                  {i + 1}
                </span>
                <input
                  className={inputClass}
                  aria-label={`Team name for captain ${label(id)}`}
                  value={names[id] ?? ""}
                  maxLength={20}
                  onChange={(e) => setNames({ ...names, [id]: e.target.value })}
                />
                <button
                  type="button"
                  aria-label="Move up"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="rounded-lg bg-court-900/5 px-2.5 py-2 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  onClick={() => move(i, 1)}
                  disabled={i === captainIds.length - 1}
                  className="rounded-lg bg-court-900/5 px-2.5 py-2 disabled:opacity-30"
                >
                  ↓
                </button>
              </div>
            ))}
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-gold/20 p-3">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-crimson"
              checked={snake}
              onChange={(e) => setSnake(e.target.checked)}
            />
            <span className="text-sm font-semibold">
              Snake draft
              <span className="block text-xs font-normal text-court-600">
                The order flips every round (1,2,3 then 3,2,1) so the first pick
                does not always get the best player.
              </span>
            </span>
          </label>
        </Card>
      )}

      {error && (
        <p className="rounded-lg bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}
      <Button
        size="lg"
        className="w-full"
        onClick={start}
        disabled={captainIds.length < 2}
      >
        Start draft · {poolSize} player{poolSize === 1 ? "" : "s"} to pick
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- step 2: drafting

function DraftBoard({ tournament: t, profiles, label, onChange }) {
  const [posFilter, setPosFilter] = useState("all");
  const d = t.draft;
  const clock = draft.onTheClock(t);
  const pool = draft.draftPool(t).filter((id) => profiles[id]);
  const live = d.status === "live" && clock !== null;
  const fullSize = draft.teamSizeNumber(t);

  const sortedPool = [...pool]
    .filter(
      (id) => posFilter === "all" || profiles[id].primaryPosition === posFilter,
    )
    .sort(
      (a, b) =>
        EXPERIENCE_RANK[profiles[a].experienceLevel] -
          EXPERIENCE_RANK[profiles[b].experienceLevel] ||
        profiles[a].fullName.localeCompare(profiles[b].fullName),
    );

  const act = (fn) => {
    fn();
    onChange();
  };

  const finish = () => {
    if (
      pool.length > 0 &&
      !window.confirm(
        `${pool.length} player(s) have not been picked. Finish anyway?`,
      )
    )
      return;
    act(() => draft.finishDraft(t.id));
  };

  const redo = () => {
    if (!window.confirm("Delete these teams and start the draft again?"))
      return;
    act(() => draft.resetDraft(t.id));
  };

  return (
    <div className="space-y-5">
      {/* who is on the clock */}
      <div
        className="rounded-2xl border-2 p-4 text-court-900 shadow-xl shadow-black/20"
        style={{
          background: "white",
          borderColor: live ? draft.TEAM_COLORS[clock] : "#34d399",
        }}
      >
        {live ? (
          <>
            <div className="text-xs font-bold uppercase tracking-wide text-court-600">
              Pick {d.picks.length + 1} of {d.order.length} · on the clock
            </div>
            <div className="text-2xl font-black leading-tight">
              {t.teams[clock].name}
            </div>
            <div className="text-sm text-court-600">
              Captain: {label(t.teams[clock].captainId)}
            </div>
          </>
        ) : (
          <>
            <div className="text-2xl font-black">Draft complete 🎉</div>
            <div className="text-sm text-court-600">
              {pool.length > 0
                ? `${pool.length} approved player(s) are not on a team yet.`
                : "Everyone is on a team."}
            </div>
          </>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="light"
            disabled={d.picks.length === 0}
            onClick={() => act(() => draft.undoPick(t.id))}
          >
            ↶ Undo last pick
          </Button>
          {live && (
            <Button size="sm" variant="light" onClick={finish}>
              Finish early
            </Button>
          )}
          {!live && pool.length > 0 && (
            <Button
              size="sm"
              variant="gold"
              onClick={() => act(() => draft.resumeDraft(t.id))}
            >
              Continue draft
            </Button>
          )}
          <Button size="sm" variant="danger" onClick={redo}>
            Redo
          </Button>
        </div>
      </div>

      {/* team rosters */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {t.teams.map((team, i) => {
          const size = team.playerIds.length;
          const missing = fullSize - size;
          return (
            <div
              key={team.id}
              className={`min-w-[11.5rem] flex-1 rounded-2xl bg-white p-3 text-court-900 shadow-lg ${
                live && clock === i ? "ring-4 ring-gold" : ""
              }`}
              style={{ borderTop: `6px solid ${draft.TEAM_COLORS[i]}` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="truncate font-black">{team.name}</div>
                <Tag tone={missing > 0 ? "gold" : "green"}>
                  {size}/{fullSize}
                </Tag>
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {team.playerIds.map((id) => (
                  <li
                    key={id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      {id === team.captainId && <span title="Captain">★ </span>}
                      {label(id)}
                    </span>
                    <span className="shrink-0 text-xs text-court-600">
                      {profiles[id]
                        ? positionShort(profiles[id].primaryPosition)
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
              {!live && missing > 0 && (
                <p className="mt-2 text-xs text-court-600">
                  Needs {missing} more for {t.teamSize}. Add guests when you
                  schedule a match.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* available players */}
      {pool.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black uppercase italic text-white">
              Available players ({pool.length})
            </h2>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by position"
          >
            <Chip
              active={posFilter === "all"}
              onClick={() => setPosFilter("all")}
            >
              All
            </Chip>
            {POSITIONS.map((p) => (
              <Chip
                key={p.id}
                active={posFilter === p.id}
                onClick={() => setPosFilter(p.id)}
              >
                {p.short}
              </Chip>
            ))}
          </div>
          {sortedPool.length === 0 ? (
            <EmptyState emoji="🔎" title="Nobody matches that filter" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {sortedPool.map((id) => (
                <PlayerCard key={id} compact profile={profiles[id]}>
                  {live && (
                    <Button
                      className="w-full"
                      onClick={() => act(() => draft.makePick(t.id, id))}
                    >
                      Draft to {t.teams[clock].name}
                    </Button>
                  )}
                </PlayerCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
