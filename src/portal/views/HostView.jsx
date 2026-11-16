import { useState } from "react";
import DashboardHero from "../components/DashBoardHero.jsx";
import { useAuth } from "../AuthContext.jsx";
import * as db from "../lib/db.js";
import { canLaunch, teamLabels } from "../lib/engineBridge.js";
import AddMatchModal from "../components/AddMatchModal.jsx";
import CreateTournamentModal from "../components/CreateTournamentModal.jsx";
import PlayerCard from "../components/PlayerCard.jsx";
import TeamDraft from "../components/TeamDraft.jsx";
import Standings from "../components/Standings.jsx";
import DemoSimulator from "../components/DemoSimulator.jsx";
import { Button, Card, EmptyState, Tag } from "../components/ui.jsx";

const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function HostView({ onLaunch }) {
  const { user, refresh, isPlayer } = useAuth();
  // Remember the open tournament so coming back from the match engine lands on it.
  const [selectedId, setSelectedIdState] = useState(() => {
    try {
      return localStorage.getItem("`${db.getNamespace()}.selectedTournament`");
    } catch {
      return null;
    }
  });
  const setSelectedId = (id) => {
    setSelectedIdState(id);
    try {
      if (id)
        localStorage.setItem("`${db.getNamespace()}.selectedTournament`", id);
      else localStorage.removeItem("`${db.getNamespace()}.selectedTournament`");
    } catch {
      /* ignore */
    }
  };
  const [creating, setCreating] = useState(false);

  const mine = db.listTournaments().filter((t) => t.hostId === user.id);
  const selected = mine.find((t) => t.id === selectedId) ?? null;

  const create = (data) => {
    const t = db.createTournament(user.id, data);
    setCreating(false);
    setSelectedId(t.id);
    refresh();
  };

  if (selected) {
    return (
      <TournamentDetail
        key={selected.id}
        tournament={selected}
        onBack={() => setSelectedId(null)}
        onLaunch={onLaunch}
        isPlayer={isPlayer}
      />
    );
  }

  return (
    <section className="space-y-5">
      <DashboardHero role="host" />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase italic text-white">
          Your tournaments
        </h1>
        <Button onClick={() => setCreating(true)}>+ New tournament</Button>
      </div>

      {mine.length === 0 ? (
        <EmptyState title="No tournaments yet">
          Create your first one to start collecting players.
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {mine.map((t) => {
            const regs = db.listRegistrations(t.id);
            const pending = regs.filter((r) => r.status === "pending").length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className="text-left"
              >
                <Card className="p-4 transition hover:-translate-y-0.5 hover:shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-lg font-black leading-tight">
                      {t.name}
                    </div>
                    <Tag tone={t.status === "open" ? "green" : "gray"}>
                      {t.status === "open" ? "Open" : "Closed"}
                    </Tag>
                  </div>
                  <div className="mt-1 text-sm text-court-600">
                    {fmtDate(t.date)}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Tag>{t.format}</Tag>
                    <Tag>{t.teamSize}</Tag>
                    <Tag tone="gold">{regs.length} registered</Tag>
                    {pending > 0 && <Tag tone="coral">{pending} to review</Tag>}
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      {creating && (
        <CreateTournamentModal
          onClose={() => setCreating(false)}
          onCreate={create}
        />
      )}
    </section>
  );
}

function TournamentDetail({ tournament: t, onBack, onLaunch, isPlayer }) {
  const { user, refresh } = useAuth();
  const [addingMatch, setAddingMatch] = useState(false);
  const [drafting, setDrafting] = useState(false);

  const profiles = db.profilesById();
  const regs = db.listRegistrations(t.id);
  const sorted = [...regs].sort((a, b) => {
    const order = { pending: 0, approved: 1, declined: 2 };
    return order[a.status] - order[b.status] || (a.seed ?? 99) - (b.seed ?? 99);
  });
  const shown = sorted.filter((r) => filter === "all" || r.status === filter);
  const approved = regs
    .filter((r) => r.status === "approved" && profiles[r.userId])
    .map((r) => ({
      userId: r.userId,
      label: profiles[r.userId].nickname || profiles[r.userId].fullName,
    }));
  const iAmRegistered = regs.some((r) => r.userId === user.id);

  const act = (fn) => {
    fn();
    refresh();
  };
  if (drafting) {
    return (
      <TeamDraft
        tournament={t}
        profiles={profiles}
        onClose={() => setDrafting(false)}
        onChange={refresh}
      />
    );
  }

  const teamLabel = (id) =>
    profiles[id]?.nickname || profiles[id]?.fullName || "Player";
  return (
    <section className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-bold text-white/70 hover:text-white"
      >
        ← All tournaments
      </button>

      <Card className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black leading-tight">{t.name}</h1>
            <div className="text-sm text-court-600">{fmtDate(t.date)}</div>
          </div>
          <Button
            size="sm"
            variant={t.status === "open" ? "light" : "gold"}
            onClick={() =>
              act(() =>
                db.updateTournament(t.id, {
                  status: t.status === "open" ? "closed" : "open",
                }),
              )
            }
          >
            {t.status === "open" ? "Close registration" : "Reopen registration"}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Tag>{t.format}</Tag>
          <Tag>{t.teamSize}</Tag>
          <Tag>Best of {t.rules.bestOf}</Tag>
          {t.entryFee && <Tag tone="gold">{t.entryFee}</Tag>}
        </div>
        {t.notes && <p className="mt-3 text-sm text-court-700">{t.notes}</p>}
      </Card>
      {db.isDemoNamespace() && (
        <DemoSimulator tournament={t} onChange={refresh} />
      )}
      {/* ---------- teams ---------- */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black uppercase italic text-white">
            Teams
          </h2>
          <Button size="sm" variant="gold" onClick={() => setDrafting(true)}>
            {t.draft ? "Open draft" : "Build teams"}
          </Button>
        </div>
        {!t.teams?.length ? (
          <EmptyState emoji="🧢" title="No teams yet">
            Choose captains and draft your approved players into teams.
          </EmptyState>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {t.teams.map((team) => (
              <Card key={team.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-black">{team.name}</div>
                  <Tag tone="gold">{team.playerIds.length} players</Tag>
                </div>
                <div className="mt-1 text-xs text-court-600">
                  ★ {teamLabel(team.captainId)} ·{" "}
                  {team.playerIds
                    .filter((id) => id !== team.captainId)
                    .map(teamLabel)
                    .join(", ")}
                </div>
              </Card>
            ))}
          </div>
        )}
        {t.draft?.status === "live" && (
          <p className="text-sm font-semibold text-gold">
            The draft is still in progress.
          </p>
        )}
      </div>

      {/* ---------- matches ---------- */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black uppercase italic text-white">
            Matches
          </h2>
          <Button size="sm" variant="gold" onClick={() => setAddingMatch(true)}>
            + Schedule match
          </Button>
        </div>
        {t.matches.length === 0 ? (
          <EmptyState emoji="📅" title="No matches scheduled">
            Add a match to launch the live scoring engine.
          </EmptyState>
        ) : (
          t.matches.map((m) => (
            <MatchCard
              key={m.id}
              tournament={t}
              match={m}
              profiles={profiles}
              onLaunch={onLaunch}
              onDelete={() => act(() => db.deleteMatch(t.id, m.id))}
            />
          ))
        )}
      </div>
      <Standings tournament={t} />
      {/* ---------- player pool ---------- */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black uppercase italic text-white">
            Player pool ({regs.length})
          </h2>
          <div className="flex gap-1 rounded-xl bg-white/10 p-1">
            {["all", "pending", "approved", "declined"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize ${filter === f ? "bg-gold text-court-900" : "text-white/70"}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {isPlayer && !iAmRegistered && (
          <Button
            variant="ghost"
            onClick={() =>
              act(() => db.registerForTournament(t.id, user.id, "", "approved"))
            }
          >
            + Add myself to this tournament as a player
          </Button>
        )}

        {shown.length === 0 ? (
          <EmptyState emoji="👥" title="Nobody here yet">
            Players register from their Player View.
          </EmptyState>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {shown.map((r) => (
              <PlayerCard
                key={r.id}
                compact
                profile={profiles[r.userId]}
                waText={`Hi! This is ${user.displayName} from "${t.name}" 🏐`}
                status={
                  <Tag
                    tone={
                      r.status === "approved"
                        ? "green"
                        : r.status === "pending"
                          ? "gold"
                          : "gray"
                    }
                  >
                    {r.status}
                  </Tag>
                }
              >
                {r.note && (
                  <p className="rounded-lg bg-gold/15 px-2 py-1 text-xs text-court-700">
                    “{r.note}”
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 border-t border-court-900/10 pt-3">
                  {r.status !== "approved" && (
                    <Button
                      size="sm"
                      onClick={() =>
                        act(() =>
                          db.updateRegistration(r.id, { status: "approved" }),
                        )
                      }
                    >
                      Approve
                    </Button>
                  )}
                  {r.status !== "declined" && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        act(() =>
                          db.updateRegistration(r.id, {
                            status: "declined",
                            seed: null,
                          }),
                        )
                      }
                    >
                      Decline
                    </Button>
                  )}
                  {r.status === "approved" && (
                    <label className="ml-auto flex items-center gap-2 text-xs font-bold text-court-600">
                      Seed
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={r.seed ?? ""}
                        onChange={(e) =>
                          act(() =>
                            db.updateRegistration(r.id, {
                              seed: e.target.value
                                ? Number(e.target.value)
                                : null,
                            }),
                          )
                        }
                        className="w-16 rounded-lg border border-court-900/15 bg-chalk px-2 py-1 text-court-900"
                      />
                    </label>
                  )}
                </div>
              </PlayerCard>
            ))}
          </div>
        )}
      </div>

      {addingMatch && (
        <AddMatchModal
          approved={approved}
          draftedTeams={t.teams ?? []}
          nextNumber={t.matches.length + 1}
          onClose={() => setAddingMatch(false)}
          onAdd={(m) => {
            db.addMatch(t.id, m);
            setAddingMatch(false);
            refresh();
          }}
        />
      )}
    </section>
  );
}

function MatchCard({ tournament, match, profiles, onLaunch, onDelete }) {
  const check = canLaunch(tournament, match, profiles);
  const done = match.status === "completed";

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-black uppercase tracking-wide text-court-600">
          {match.round || "Match"}
        </span>
        <Tag tone={done ? "green" : "gold"}>
          {done ? "Completed" : "Scheduled"}
        </Tag>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        {match.teams.map((team, i) => (
          <div
            key={i}
            className={`min-w-0 ${i === 1 ? "order-3 text-right" : ""}`}
          >
            <div
              className={`truncate text-lg font-black ${done && match.result.winner === i ? "text-crimson" : ""}`}
            >
              {done && match.result.winner === i ? "🏆 " : ""}
              {team.name}
            </div>
            <div className="text-xs text-court-600">
              {teamLabels(team, profiles).join(", ")}
            </div>
          </div>
        ))}
        <div className="order-2 self-center text-center">
          {done ? (
            <div className="text-2xl font-black">
              {match.result.sets[0]} – {match.result.sets[1]}
            </div>
          ) : (
            <div className="text-sm font-black italic text-court-600">VS</div>
          )}
        </div>
      </div>

      {done && (
        <div className="mt-2 text-center text-xs text-court-600">
          {match.result.setScores.map((s) => s.join("-")).join("  ·  ")}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant={done ? "light" : "primary"}
          disabled={!check.ok}
          onClick={() => onLaunch(tournament, match)}
        >
          {done ? "Open in match engine" : "▶ Launch match engine"}
        </Button>
        <Button variant="danger" size="sm" onClick={onDelete}>
          Delete
        </Button>
        {!check.ok && (
          <span className="text-xs font-semibold text-crimson">
            {check.reason}
          </span>
        )}
      </div>
    </Card>
  );
}
