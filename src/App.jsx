import MatchAlerts from "./MatchAlerts.jsx";
import QuickMatchSetup from "./QuickMatchSetup.jsx";
// src/App.jsx
import { buildEngineMatch } from "./portal/lib/engineBridge.js";
import * as db from "./portal/lib/db.js";
import Portal from "./portal/Portal.jsx";
import { useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import WelcomeScreen from "./WelcomeScreen.jsx";
import MatchCutscene from "./MatchCutscene.jsx";
import {
  createMatch,
  reducer,
  isValidMatch,
  isDecidingSet,
  isSetFresh,
  pointsToWin,
  setsToWin,
  parseRoster,
  setupProblems,
  canLiberoEnter,
  LIMITS,
  MAX_LABEL,
  MAX_ROSTER,
} from "./matchEngine.js";

const STORAGE_KEY = "love-at-first-spike-match-v4";
const DEFAULT_TEAM_COLORS = ["#f97316", "#38bdf8"];
const TEAM_COLORS_KEY = "love-at-first-spike-team-colors-v1";

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function hexToRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const linear = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(a, b) {
  const values = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function getLiberoColor(teamColors) {
  const candidates = [
    "#a855f7", "#22c55e", "#ec4899", "#facc15", "#ef4444",
    "#14b8a6", "#e879f9", "#84cc16", "#6366f1", "#f43f5e",
    "#d946ef", "#0d9488", "#7c3aed", "#65a30d",
  ];

  return candidates
    .map((candidate) => {
      const scores = teamColors.map((teamColor) => {
        const a = hexToRgb(candidate);
        const b = hexToRgb(teamColor);
        const distance = Math.sqrt(
          (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2,
        ) / 441.67295593;
        const contrast = Math.min(contrastRatio(candidate, teamColor) / 7, 1);
        return distance * 0.65 + contrast * 0.35;
      });
      return { color: candidate, score: Math.min(...scores) };
    })
    .sort((a, b) => b.score - a.score)[0].color;
}

function loadTeamColors() {
  try {
    const saved = JSON.parse(localStorage.getItem(TEAM_COLORS_KEY));
    if (
      Array.isArray(saved) &&
      saved.length === 2 &&
      saved.every((color) => /^#[0-9a-fA-F]{6}$/.test(color))
    ) {
      return saved;
    }
  } catch {
    /* use defaults */
  }
  return [...DEFAULT_TEAM_COLORS];
}
const CARD_BG = "#1e293b";

// Court geometry. Lineup index k is court position k + 1.
// position -> [column, row]. Row 0 is the front row (next to the net).
const TILE = 64;
const GAP = 8;
const SLOT_POS = {
  4: [0, 0],
  3: [1, 0],
  2: [2, 0],
  5: [0, 1],
  6: [1, 1],
  1: [2, 1],
};
const COURT_ROWS = [
  [4, 3, 2],
  [5, 6, 1],
];

const CSS = `
/* Players slide around the court when a team rotates */
.tile {
  position: absolute;
  will-change: left, top;
  transition: left 650ms cubic-bezier(.45,.05,.25,1), top 650ms cubic-bezier(.45,.05,.25,1);
  animation: pop 350ms ease-out;
}
.pop { animation: pop 350ms ease-out; }
@keyframes pop {
  from { transform: scale(.55); opacity: 0; }
  to { transform: none; opacity: 1; }
}

/* Highlight on tiles that can be tapped to complete a swap */
.target { animation: targetPulse 1s ease-in-out infinite; }
@keyframes targetPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(250,204,21,0); }
  50% { box-shadow: 0 0 0 4px rgba(250,204,21,.45); }
}

/* Serving ball: drops in on the serving team, then bounces and spins */
.ballIn {
  position: relative;
  width: 44px;
  height: 56px;
  animation: ballDrop 600ms cubic-bezier(.3,1.4,.5,1) both;
}
.ballBounce {
  font-size: 32px;
  line-height: 1;
  text-align: center;
  animation: ballBounce 900ms cubic-bezier(.3,0,.6,1) infinite;
}
.ballSpin { display: inline-block; animation: ballSpin 2.4s linear infinite; }
.ballShadow {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 26px;
  height: 6px;
  margin-left: -13px;
  border-radius: 50%;
  background: rgba(0,0,0,.45);
  animation: ballShadow 900ms cubic-bezier(.3,0,.6,1) infinite;
}
@keyframes ballDrop {
  from { transform: translateY(-50px) scale(.5); opacity: 0; }
  to { transform: none; opacity: 1; }
}
@keyframes ballBounce {
  0%, 100% { transform: translateY(16px); }
  50% { transform: translateY(-4px); }
}
@keyframes ballSpin { to { transform: rotate(360deg); } }
@keyframes ballShadow {
  0%, 100% { transform: scaleX(1); opacity: .5; }
  50% { transform: scaleX(.55); opacity: .25; }
}

/* + Point button: a bright swoosh sweeps across it on every click */
.pointBtn { position: relative; overflow: hidden; transition: transform 120ms, filter 120ms; }
.pointBtn:not(:disabled):hover { filter: brightness(1.1); }
.pointBtn:not(:disabled):active { transform: scale(.94); }
.swoosh {
  position: absolute;
  top: -20%;
  bottom: -20%;
  left: -60%;
  width: 45%;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.95), transparent);
  transform: skewX(-20deg);
  pointer-events: none;
  animation: swoosh 520ms ease-out forwards;
}
@keyframes swoosh { from { left: -60%; } to { left: 130%; } }

/* The score pops whenever it changes */
.scorePop { animation: scorePop 350ms ease-out; }
@keyframes scorePop {
  from { transform: scale(1.35); filter: brightness(1.6); }
  to { transform: none; filter: none; }
}

@media (prefers-reduced-motion: reduce) {
  .tile, .pop, .target, .ballIn, .ballBounce, .ballSpin, .ballShadow,
  .swoosh, .scorePop, .pointBtn {
    animation: none !important;
    transition: none !important;
  }
}
`;

// Load a saved match so an accidental refresh does not lose anything.
function loadMatch() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createMatch();
    const m = JSON.parse(raw);
    return isValidMatch(m) ? m : createMatch();
  } catch {
    return createMatch();
  }
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.2;
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    setTimeout(() => ctx.close(), 800);
  } catch {
    /* sound is optional */
  }
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// Long names get a smaller font so they still fit in a tile.
function labelFontSize(label) {
  const n = label.trim().length;
  if (n <= 2) return 24;
  if (n <= 4) return 18;
  if (n <= 7) return 14;
  return 12;
}

// =====================================================================
// SETUP PAGE
// =====================================================================


function NumberField({ label, hint, value, limits, disabled, onCommit }) {
  const [min, max] = limits;
  const [text, setText] = useState(String(value));

  useEffect(() => setText(String(value)), [value]);

  const commit = () => {
    const n = parseInt(text, 10);
    if (Number.isNaN(n)) {
      setText(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, n));
    setText(String(clamped));
    onCommit(clamped);
  };

  return (
    <label style={{ display: "block", textAlign: "left" }}>
      <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 4 }}>
        {label}
      </div>
      <input
        type="number"
        value={text}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        style={{
          width: "100%",
          padding: 8,
          fontSize: 16,
          borderRadius: 8,
          border: "none",
          background: disabled ? "#2b3a4f" : "#334155",
          color: "white",
          opacity: disabled ? 0.6 : 1,
        }}
      />
      <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
        {hint || `${min} to ${max}`}
      </div>
    </label>
  );
}

function RulesCard({ match, dispatch }) {
  const r = match.rules;
  const update = (patch) => dispatch({ type: "SET_RULES", rules: patch });

  const stepButton = (label, delta) => {
    const next = r.bestOf + delta;
    const off = next < LIMITS.bestOf[0] || next > LIMITS.bestOf[1];
    return (
      <button
        onClick={() => update({ bestOf: next })}
        disabled={off}
        style={{
          width: 40,
          height: 40,
          fontSize: 20,
          borderRadius: 8,
          border: "1px solid #64748b",
          background: "transparent",
          color: "white",
          cursor: off ? "not-allowed" : "pointer",
          opacity: off ? 0.4 : 1,
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      style={{
        background: CARD_BG,
        borderRadius: 16,
        padding: 20,
        maxWidth: 560,
        margin: "0 auto",
      }}
    >
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 6 }}>
          Number of sets
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
          }}
        >
          {stepButton("−", -2)}
          <div style={{ fontSize: 20, fontWeight: "bold", minWidth: 150 }}>
            Best of {r.bestOf}
            <div
              style={{ fontSize: 12, fontWeight: "normal", color: "#94a3b8" }}
            >
              first to {setsToWin(r)} {setsToWin(r) === 1 ? "set" : "sets"}
            </div>
          </div>
          {stepButton("+", 2)}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <NumberField
          label="Points per set"
          value={r.setPoints}
          limits={LIMITS.setPoints}
          onCommit={(v) => update({ setPoints: v })}
        />
        <NumberField
          label="Points in deciding set"
          value={r.decidingPoints}
          limits={LIMITS.decidingPoints}
          disabled={r.bestOf === 1}
          hint={r.bestOf === 1 ? "Not used in best of 1" : undefined}
          onCommit={(v) => update({ decidingPoints: v })}
        />
        <NumberField
          label="Timeouts per team, per set"
          value={r.timeoutsPerSet}
          limits={LIMITS.timeoutsPerSet}
          onCommit={(v) => update({ timeoutsPerSet: v })}
        />
        <NumberField
          label="Timeout length (seconds)"
          value={r.timeoutSeconds}
          limits={LIMITS.timeoutSeconds}
          hint="120 = 2 minutes"
          onCommit={(v) => update({ timeoutSeconds: v })}
        />
        <NumberField
          label="Regular substitutions per team, per set"
          value={r.substitutionsPerSet ?? 6}
          limits={LIMITS.substitutionsPerSet}
          hint="6 standard · 8 for eligible trial formats"
          onCommit={(v) => update({ substitutionsPerSet: v })}
        />
      </div>
    </div>
  );
}

const smallButton = {
  padding: "6px 12px",
  borderRadius: 8,
  border: "1px solid #64748b",
  background: "transparent",
  color: "white",
  cursor: "pointer",
  fontSize: 13,
};

function TeamSetup({ team, match, dispatch, colors, onColorChange }) {
  const color = colors[team];
  const rosterText = match.setup.rosterText[team];
  const court = match.setup.court[team];
  const liberos = match.setup.liberos?.[team] || (match.setup.libero[team] ? [match.setup.libero[team]] : []);
  const labels = parseRoster(rosterText);
  const problems = setupProblems(match)[team];

  // Players that can still be chosen for a court position (not used elsewhere, not the libero).
  const optionsFor = (slot) => {
    const taken = new Set(court.filter((c, i) => i !== slot && c));
    liberos.forEach((l) => taken.add(l));
    return labels.filter((l) => !taken.has(l));
  };
  const liberoOptions = labels.filter((l) => !court.includes(l));

  const selectBase = {
    background: "#334155",
    color: "white",
    borderRadius: 8,
    colorScheme: "dark",
    fontSize: 16,
  };

  return (
    <div
      style={{
        background: `linear-gradient(155deg, ${hexToRgba(color, 0.28)}, ${CARD_BG} 58%)`,
        borderRadius: 16,
        padding: 20,
        width: 420,
        maxWidth: "100%",
        borderTop: `4px solid ${color}`,
        textAlign: "left",
      }}
    >
      <input
        value={match.names[team]}
        onChange={(e) =>
          dispatch({ type: "SET_NAME", team, name: e.target.value })
        }
        placeholder={`Team ${team === 0 ? "A" : "B"} name`}
        style={{
          width: "100%",
          fontSize: 20,
          textAlign: "center",
          padding: 8,
          borderRadius: 8,
          border: "none",
          background: "#334155",
          color: "white",
          marginBottom: 14,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "10px 12px",
          marginBottom: 14,
          borderRadius: 10,
          background: hexToRgba(color, 0.16),
          border: `1px solid ${hexToRgba(color, 0.55)}`,
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: "bold" }}>Team background color</div>
          <div style={{ fontSize: 11, color: "#cbd5e1" }}>Choose this team's match color</div>
        </div>
        <input
          type="color"
          aria-label={`Choose Team ${team === 0 ? "A" : "B"} color`}
          value={color}
          onChange={(e) => onColorChange(team, e.target.value)}
          style={{
            width: 54,
            height: 40,
            padding: 3,
            border: "1px solid #94a3b8",
            borderRadius: 8,
            background: "#0f172a",
            cursor: "pointer",
          }}
        />
      </div>

      {/* Who serves first */}
      <div
        style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}
      >
        <button
          onClick={() => dispatch({ type: "SET_FIRST_SERVER", team })}
          style={{
            ...smallButton,
            borderColor: match.serving === team ? color : "#64748b",
            background: match.serving === team ? color : "transparent",
            color: match.serving === team ? "#0f172a" : "white",
            fontWeight: match.serving === team ? "bold" : "normal",
          }}
        >
          {match.serving === team ? "🏐 Serves first" : "Serve first"}
        </button>
      </div>

      {/* Players list */}
      <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 4 }}>
        Players (jersey numbers or names, separated by commas)
      </div>
      <textarea
        value={rosterText}
        onChange={(e) =>
          dispatch({ type: "SET_ROSTER", team, text: e.target.value })
        }
        rows={3}
        placeholder="e.g. 4, 5, 77, 11, 23, 8, 9"
        style={{
          width: "100%",
          padding: 8,
          fontSize: 16,
          borderRadius: 8,
          border: "none",
          background: "#334155",
          color: "white",
          resize: "vertical",
          fontFamily: "inherit",
        }}
      />
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          margin: "6px 0 16px",
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 12, color: "#94a3b8" }}>
          {labels.length} player{labels.length === 1 ? "" : "s"} · max{" "}
          {MAX_ROSTER}, {MAX_LABEL} characters each
        </span>
        <button
          onClick={() => dispatch({ type: "FILL_EXAMPLE", team })}
          style={smallButton}
        >
          Example
        </button>
      </div>

      {/* Up to two designated liberos; libero changes do not count as regular substitutions. */}
      <div style={{ fontSize: 13, color: "#67e8f9", marginBottom: 4 }}>
        Libero selection (up to 2)
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
        {liberoOptions.map((label) => (
          <label key={label} style={{ display: "flex", alignItems: "center", gap: 6, background: "#26374b", padding: 8, borderRadius: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={liberos.includes(label)}
              disabled={!liberos.includes(label) && liberos.length >= 2}
              onChange={(e) => dispatch({ type: "SET_LIBEROS", team, values: e.target.checked ? [...liberos, label] : liberos.filter((l) => l !== label) })}
            />
            {label}
          </label>
        ))}
        {liberoOptions.length === 0 && <div style={{ color: "#94a3b8", fontSize: 12 }}>Add roster players not in the starting six to select a libero.</div>}
      </div>

      {/* Starting six */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <div style={{ fontSize: 13, color: "#cbd5e1" }}>Starting six</div>
        <button
          onClick={() => dispatch({ type: "AUTO_FILL", team })}
          style={smallButton}
        >
          Auto-fill
        </button>
      </div>

      <div
        style={{
          borderTop: "3px solid #94a3b8",
          width: 3 * TILE + 2 * GAP,
          margin: "0 auto 10px",
          fontSize: 11,
          color: "#94a3b8",
          paddingTop: 4,
          letterSpacing: 2,
        }}
      >
        NET
      </div>
      {COURT_ROWS.map((row, r) => (
        <div
          key={r}
          style={{
            display: "flex",
            gap: GAP,
            justifyContent: "center",
            marginBottom: GAP,
          }}
        >
          {row.map((pos) => (
            <div
              key={pos}
              style={{ position: "relative", width: TILE, height: TILE }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  left: 7,
                  fontSize: 10,
                  color: "#94a3b8",
                  pointerEvents: "none",
                  zIndex: 1,
                }}
              >
                {pos}
              </span>
              <select
                value={court[pos - 1]}
                onChange={(e) =>
                  dispatch({
                    type: "SET_COURT",
                    team,
                    index: pos - 1,
                    value: e.target.value,
                  })
                }
                style={{
                  ...selectBase,
                  width: "100%",
                  height: "100%",
                  textAlign: "center",
                  textAlignLast: "center",
                  paddingTop: 12,
                  border:
                    pos === 1 ? `2px solid ${color}` : "2px solid transparent",
                }}
              >
                <option value="">–</option>
                {optionsFor(pos - 1).map((l, i) => (
                  <option key={`${l}-${i}`} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      ))}
      <div style={{ fontSize: 12, color: "#94a3b8", textAlign: "center" }}>
        Position 1 (outlined) is the server. Everyone not chosen becomes a
        reserve.
      </div>

      {/* Problems or ready */}
      <div style={{ marginTop: 14, fontSize: 13 }}>
        {problems.length === 0 ? (
          <div style={{ color: "#4ade80" }}>✓ Ready</div>
        ) : (
          problems.map((p) => (
            <div key={p} style={{ color: "#fca5a5", marginBottom: 4 }}>
              • {p}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function SetupPage({ match, dispatch, colors, onColorChange }) {
  return (
    <QuickMatchSetup
      match={match}
      dispatch={dispatch}
      RulesCard={RulesCard}
      TeamSetup={(props) => <TeamSetup {...props} colors={colors} onColorChange={onColorChange} />}
    />
  );
}

// =====================================================================
// MATCH PAGE
// =====================================================================

function TimeoutOverlay({ match, dispatch, colors }) {
  const t = match.activeTimeout;
  const endsAt = t ? t.endsAt : null;
  const [now, setNow] = useState(Date.now());
  const beeped = useRef(false);

  useEffect(() => {
    if (endsAt === null) return undefined;
    beeped.current = Date.now() >= endsAt; // no beep if it already ended before a refresh
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const msLeft = endsAt === null ? 0 : Math.max(0, endsAt - now);
  const done = t !== null && msLeft === 0;

  useEffect(() => {
    if (t && done && !beeped.current) {
      beeped.current = true;
      beep();
    }
  }, [t, done]);

  if (!t) return null;

  const total = match.rules.timeoutSeconds * 1000;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, msLeft / total);
  const color = colors[t.team];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(2, 6, 23, 0.9)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
      }}
    >
      <div style={{ fontSize: 20, marginBottom: 16, color }}>
        {match.names[t.team]} timeout
      </div>

      <div style={{ position: "relative", width: 180, height: 180 }}>
        <svg width="180" height="180" style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#334155"
            strokeWidth="10"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={done ? "#ef4444" : color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 44,
            fontWeight: "bold",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatTime(Math.ceil(msLeft / 1000))}
        </div>
      </div>

      <div style={{ height: 28, marginTop: 16, fontSize: 18 }}>
        {done ? "Time's up!" : ""}
      </div>

      <button
        onClick={() => dispatch({ type: "END_TIMEOUT" })}
        style={{
          marginTop: 8,
          padding: "12px 32px",
          fontSize: 18,
          borderRadius: 8,
          border: "none",
          background: done ? "#ef4444" : "#f8fafc",
          color: done ? "white" : "#0f172a",
          fontWeight: "bold",
          cursor: "pointer",
        }}
      >
        {done ? "Resume play" : "End timeout early"}
      </button>
    </div>
  );
}

function ServeBall() {
  return (
    <div className="ballIn" role="img" aria-label="Serving">
      <div className="ballBounce">
        <span className="ballSpin">🏐</span>
      </div>
      <div className="ballShadow" />
    </div>
  );
}

// Court with animated rotation. Tap a player to start a substitution or a libero move.
function Court({ team, match, selection, onPick, canSub, colors, liberoColor }) {
  const lineup = match.lineups[team];
  const color = colors[team];
  const lib = match.libero[team];
  const allLiberos = match.liberoOptions?.[team] || (lib ? [lib] : []);
  const cover = match.liberoCover[team];
  const sel = selection && selection.team === team ? selection : null;

  const width = 3 * TILE + 2 * GAP;
  const height = 2 * TILE + GAP;

  return (
    <div>
      <div
        style={{
          borderTop: "3px solid #94a3b8",
          width,
          margin: "0 auto 10px",
          fontSize: 11,
          color: "#94a3b8",
          paddingTop: 4,
          letterSpacing: 2,
        }}
      >
        NET
      </div>

      <div style={{ position: "relative", width, height, margin: "0 auto" }}>
        {Object.entries(SLOT_POS).map(([pos, [col, row]]) => (
          <div
            key={pos}
            style={{
              position: "absolute",
              left: col * (TILE + GAP),
              top: row * (TILE + GAP),
              width: TILE,
              height: TILE,
              borderRadius: 8,
              border: "1px dashed #475569",
            }}
          />
        ))}

        {/* Players are keyed by id, so they glide from slot to slot when the lineup rotates */}
        {lineup.map((p, k) => {
          const pos = k + 1;
          const [col, row] = SLOT_POS[pos];
          const isLibero = allLiberos.some((registered) => registered.id === p.id);
          const selected =
            !!sel && sel.kind === "court" && sel.index === k && !isLibero;

          let target = false;
          if (canSub && sel) {
            if (sel.kind === "reserve") target = !isLibero;
            if (sel.kind === "libero") target = canLiberoEnter(match, team, k);
          }

          const border = selected
            ? "2px solid #facc15"
            : isLibero
              ? "2px solid #22d3ee"
              : pos === 1
                ? `2px solid ${color}`
                : "2px solid transparent";

          return (
            <div
              key={p.id}
              className="tile"
              style={{
                left: col * (TILE + GAP),
                top: row * (TILE + GAP),
                width: TILE,
                height: TILE,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  left: 7,
                  fontSize: 10,
                  color: "#94a3b8",
                  pointerEvents: "none",
                  zIndex: 1,
                }}
              >
                {pos}
              </span>
              {isLibero && (
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    right: 7,
                    fontSize: 10,
                    fontWeight: "bold",
                    color: "#67e8f9",
                    pointerEvents: "none",
                    zIndex: 1,
                  }}
                >
                  L
                </span>
              )}
              <div
                className={target ? "target" : undefined}
                title={isLibero ? "Tap to take the libero off" : p.label}
                onClick={() =>
                  canSub && onPick({ team, kind: "court", index: k })
                }
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 8,
                  border,
                  background: isLibero ? liberoColor : hexToRgba(color, 0.34),
                  color: "white",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 4,
                  lineHeight: 1.1,
                  textAlign: "center",
                  overflowWrap: "anywhere",
                  fontSize: labelFontSize(p.label),
                  cursor: canSub ? "pointer" : "default",
                  boxShadow: selected
                    ? "0 0 0 3px rgba(250,204,21,.4)"
                    : undefined,
                }}
              >
                <span>{p.label}</span>
                {isLibero && cover && (
                  <span style={{ fontSize: 9, color: "#a5f3fc", marginTop: 2 }}>
                    for {cover.label}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Libero tile and reserve (substitution) panel beside the court.
function Reserves({ team, match, selection, onPick, canSub, colors, liberoColor }) {
  const reserves = match.reserves[team];
  const color = colors[team];
  const activeLib = match.libero[team];
  const allLiberos = match.liberoOptions?.[team] || (activeLib ? [activeLib] : []);
  const cover = match.liberoCover[team];
  const libOnCourt = !!cover;
  const sel = selection && selection.team === team ? selection : null;
  // Only show the matching original starter after the user selects the
  // substitute currently occupying that player's place on court.
  const selectedCourtPlayer =
    sel?.kind === "court" ? match.lineups[team][sel.index] : null;
  const selectedPair = selectedCourtPlayer
    ? (match.substitutionPairs?.[team] || []).find(
        (pair) =>
          !pair.returned &&
          pair.substituteId === selectedCourtPlayer.id &&
          (match.lineups[team].some(
            (player) => player.id === pair.substituteId,
          ) || cover?.id === pair.substituteId),
      )
    : null;
  const eligibleReturnId = selectedPair?.starterId ?? null;

  return (
    <div style={{ width: 92 }}>
      {allLiberos.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, letterSpacing: 2, color: "#67e8f9", marginBottom: 8 }}>LIBEROS</div>
          {allLiberos.map((lib) => {
            const onCourt = !!activeLib && activeLib.id === lib.id && libOnCourt;
            const selected = !!sel && sel.kind === "libero" && sel.liberoId === lib.id;
            return (
              <div key={lib.id} className="pop" style={{ marginBottom: 8 }}>
                <div
                  onClick={() => canSub && !libOnCourt && onPick({ team, kind: "libero", liberoId: lib.id })}
                  title={onCourt ? "This libero is on court" : "Tap, then tap a back-row player"}
                  style={{ width: 88, minHeight: 52, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 4, borderRadius: 8, background: liberoColor, border: selected ? "2px solid #facc15" : `2px solid ${liberoColor}`, color: "white", fontSize: labelFontSize(lib.label), lineHeight: 1.1, overflowWrap: "anywhere", opacity: libOnCourt && !onCourt ? 0.45 : 1, cursor: canSub && !libOnCourt ? "pointer" : "default" }}
                >{lib.label}</div>
                <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>{onCourt ? `On court for ${cover.label}` : libOnCourt ? "Another libero is on court" : "On the bench"}</div>
              </div>
            );
          })}
        </div>
      )}

      <div
        style={{
          fontSize: 11,
          letterSpacing: 2,
          color: "#94a3b8",
          marginBottom: 8,
        }}
      >
        RESERVES
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: GAP }}>
        {reserves.length === 0 && (
          <div style={{ fontSize: 12, color: "#94a3b8" }}>No reserves</div>
        )}
        {reserves.map((p, i) => {
          const selected = !!sel && sel.kind === "reserve" && sel.index === i;
          const eligibleReturn = eligibleReturnId === p.id;
          const target = canSub && !!sel && sel.kind === "court" && (!selectedPair || eligibleReturn);
          return (
            <div key={p.id} className="pop">
              <div
                className={target ? "target" : undefined}
                title={p.label}
                onClick={() =>
                  canSub && onPick({ team, kind: "reserve", index: i })
                }
                style={{
                  width: 88,
                  minHeight: 52,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: 4,
                  borderRadius: 8,
                  background: eligibleReturn ? "#bae6fd" : hexToRgba(color, 0.34),
                  border: selected
                    ? "2px solid #facc15"
                    : eligibleReturn
                      ? "2px solid #38bdf8"
                      : "2px solid transparent",
                  color: eligibleReturn ? "#082f49" : "white",
                  fontSize: labelFontSize(p.label),
                  lineHeight: 1.1,
                  overflowWrap: "anywhere",
                  cursor: canSub ? "pointer" : "default",
                  boxShadow: selected
                    ? "0 0 0 3px rgba(250,204,21,.4)"
                    : eligibleReturn
                      ? "0 0 0 3px rgba(56,189,248,.22)"
                      : undefined,
                  fontWeight: eligibleReturn ? 800 : 400,
                }}
              >
                {p.label}
                {eligibleReturn && (
                  <span style={{ display: "block", fontSize: 9, fontWeight: 800, marginTop: 3, letterSpacing: 0.5 }}>RETURN</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TeamCard({ team, match, dispatch, selection, onPick, colors, liberoColor }) {
  const color = colors[team];
  const finished = match.winner !== null;
  const fresh = isSetFresh(match);
  const serving = match.serving === team;
  const left = match.timeouts[team];
  const lib = match.libero[team];
  const allLiberos = match.liberoOptions?.[team] || (lib ? [lib] : []);

  const substitutionLimit = match.rules.substitutionsPerSet ?? 6;
  const pointsOff = finished || !!match.activeTimeout;
  const timeoutOff = finished || left === 0 || !!match.activeTimeout;
  const limitReached = !fresh && match.subsUsed[team] >= substitutionLimit;
  const canSub = !finished && !match.activeTimeout && !limitReached;
  const sel = selection && selection.team === team ? selection : null;

  let hint = limitReached
    ? `Regular substitution limit reached (${substitutionLimit} per set).`
    : "";
  if (canSub) {
    if (!sel) {
      hint = allLiberos.length
        ? "Substitute: tap a court player, then a reserve. Libero: tap a libero, then a back-row player."
        : "To substitute: tap a court player, then a reserve.";
    } else if (sel.kind === "court") hint = "Now tap a reserve to swap in.";
    else if (sel.kind === "reserve")
      hint = "Now tap the court player to swap out.";
    else
      hint =
        "Now tap a back-row player (positions 5, 6 or 1) to replace. The libero cannot serve.";
  }

  return (
    <div
      style={{
        background: `linear-gradient(155deg, ${hexToRgba(color, 0.34)}, ${CARD_BG} 62%)`,
        borderRadius: 16,
        padding: 24,
        width: "100%",
        minWidth: 0,
        maxWidth: "none",
        boxSizing: "border-box",
        padding: "clamp(8px, 1.8vw, 24px)",
        borderTop: `4px solid ${color}`,
      }}
    >
      <input
        value={match.names[team]}
        onChange={(e) =>
          dispatch({ type: "SET_NAME", team, name: e.target.value })
        }
        style={{
          width: "100%",
          fontSize: "clamp(12px, 2.5vw, 22px)",
          minWidth: 0,
          boxSizing: "border-box",
          textAlign: "center",
          padding: 8,
          borderRadius: 8,
          border: "none",
          background: "#334155",
          color: "white",
        }}
      />

      <div
        key={match.points[team]}
        className="scorePop"
        style={{
          fontSize: "clamp(40px, 8vw, 96px)",
          fontWeight: "bold",
          lineHeight: 1,
          margin: "20px 0",
          textAlign: "center",
        }}
      >
        {match.points[team]}
      </div>

      <div style={{ marginBottom: 8 }}>Sets won: {match.sets[team]}</div>

      {/* The serving ball lives on whichever side is serving */}
      <div
        style={{
          height: 64,
          marginBottom: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        {serving && !finished && (
          <>
            <ServeBall />
            <span style={{ fontSize: 13, letterSpacing: 2, color }}>
              SERVING
            </span>
          </>
        )}
        {!serving && fresh && (
          <button
            onClick={() => dispatch({ type: "SET_FIRST_SERVER", team })}
            style={{
              padding: "4px 12px",
              borderRadius: 6,
              border: "1px solid #64748b",
              background: "transparent",
              color: "white",
              cursor: "pointer",
            }}
          >
            Serve first
          </button>
        )}
      </div>

      {/* Court on the left, libero and reserves beside it */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 20,
          justifyContent: "center",
          alignItems: "flex-start",
          marginTop: 24,
        }}
      >
        <Court
          team={team}
          match={match}
          selection={selection}
          onPick={onPick}
          canSub={canSub}
          colors={colors}
          liberoColor={liberoColor}
        />
        <Reserves
          team={team}
          match={match}
          selection={selection}
          onPick={onPick}
          canSub={canSub}
          colors={colors}
          liberoColor={liberoColor}
        />
      </div>

      <div
        style={{ fontSize: 12, color: "#94a3b8", marginTop: 12, minHeight: 32 }}
      >
        {hint}
      </div>
    </div>
  );
}

function MatchControls({ match, dispatch, colors }) {
  const finished = match.winner !== null;
  const blocked = finished || !!match.activeTimeout;
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "stretch", flexWrap: "wrap", gap: 12, margin: "18px auto 24px", padding: 12, maxWidth: 760, borderRadius: 14, background: "#0f172a", border: "1px solid #334155" }}>
      {[0, 1].map((team) => {
        const left = match.timeouts[team];
        const color = colors[team];
        const timeoutOff = blocked || left === 0;
        return (
          <div key={team} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 8, padding: 6 }}>
            <button className="pointBtn" onClick={() => dispatch({ type: "POINT", team })} disabled={blocked} style={{ fontSize: 18, padding: "10px 20px", borderRadius: 8, border: "none", background: color, color: "#0f172a", fontWeight: "bold", cursor: blocked ? "not-allowed" : "pointer", opacity: blocked ? 0.4 : 1 }}>+ {match.names[team]} Point</button>
            <button onClick={() => dispatch({ type: "TIMEOUT", team, now: Date.now() })} disabled={timeoutOff} style={{ padding: "9px 14px", borderRadius: 8, border: `1px solid ${color}`, background: "transparent", color: "white", cursor: timeoutOff ? "not-allowed" : "pointer", opacity: timeoutOff ? 0.4 : 1 }}>⏱ Timeout ({left})</button>
          </div>
        );
      })}
    </div>
  );
}

function SubstitutionReport({ match, colors }) {
  const records = match.substitutionHistory || [];
  const liberoRecords = match.liberoHistory || [];
  if (match.winner === null) return null;
  const sets = Array.from({ length: match.currentSet }, (_, i) => i + 1);
  const limit = match.rules.substitutionsPerSet ?? 6;
  return (
    <section style={{ marginTop: 28, padding: 18, borderRadius: 14, background: CARD_BG, border: "1px solid #475569" }}>
      <h3 style={{ margin: "0 0 14px", textAlign: "center" }}>Final substitution report</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12, marginBottom: 16 }}>
        {[0, 1].map((team) => <div key={team} style={{ textAlign: "center", borderTop: `3px solid ${colors[team]}`, padding: 10, background: "#0f172a", borderRadius: 8 }}><div style={{ fontSize: 12, color: "#cbd5e1" }}>{match.names[team]}</div><div style={{ fontSize: 28, fontWeight: 800 }}>{records.filter((r) => r.team === team).length}</div><div style={{ fontSize: 11, color: "#94a3b8" }}>regular substitutions across match</div></div>)}
      </div>
      <h4 style={{ margin: "12px 0 6px" }}>Regular substitutions by set</h4>
      {sets.map((set) => (
        <div key={set} style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #475569" }}>
          <strong>Set {set}</strong>
          {[0, 1].map((team) => {
            const rows = records.filter((r) => r.set === set && r.team === team);
            return <div key={team} style={{ marginTop: 5, fontSize: 13 }}><span style={{ color: colors[team], fontWeight: 700 }}>{match.names[team]} ({rows.length}/{limit}):</span> {rows.length ? rows.map((r, i) => <span key={`${r.set}-${r.team}-${i}`}>{i ? " · " : ""}{r.outgoing} → {r.incoming}</span>) : "None"}</div>;
          })}
        </div>
      ))}
      <h4 style={{ margin: "18px 0 6px" }}>Libero replacement history (separate)</h4>
      {liberoRecords.length ? liberoRecords.map((r, i) => <div key={`${r.set}-${r.team}-${i}`} style={{ fontSize: 12, marginTop: 4 }}><span style={{ color: colors[r.team], fontWeight: 700 }}>{match.names[r.team]}</span> · Set {r.set}: {r.libero} {r.action} {r.covered ? `for ${r.covered}` : ""}</div>) : <div style={{ fontSize: 12, color: "#94a3b8" }}>No libero replacements recorded.</div>}
      <div style={{ marginTop: 14, fontSize: 11, color: "#94a3b8" }}>Regular substitutions are limited to {limit} per team per set. Libero replacements are separate and do not use this allowance.</div>
    </section>
  );
}

function LiveSubstitutionTracker({ match, colors }) {
  const limit = match.rules.substitutionsPerSet ?? 6;
  const records = (match.substitutionHistory || []).slice(-6).reverse();

  return createPortal((
    <section
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        transform: "none",
        zIndex: 100,
        margin: 0,
        padding: "10px 16px",
        width: "100%",
        maxWidth: "none",
        boxSizing: "border-box",
        borderRadius: "14px 14px 0 0",
        background: "rgba(15,23,42,.97)",
        border: "1px solid #475569",
        boxShadow: "0 8px 24px rgba(0,0,0,.28)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <strong style={{ fontSize: 12, letterSpacing: 1.5, color: "#e2e8f0" }}>SUBSTITUTIONS · SET {match.currentSet}</strong>
        <span style={{ fontSize: 10, color: "#94a3b8" }}>Libero replacements tracked separately</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
        {[0, 1].map((team) => (
          <div key={team} style={{ minWidth: 0, padding: "9px 10px", borderRadius: 9, background: "#1e293b", borderTop: `3px solid ${colors[team]}` }}>
            <div style={{ fontSize: 11, color: "#cbd5e1", overflowWrap: "anywhere" }}>{match.names[team]}</div>
            <div style={{ fontSize: 21, fontWeight: 850, color: "white", fontVariantNumeric: "tabular-nums" }}>
              {match.subsUsed[team]} <span style={{ color: "#94a3b8", fontSize: 14, fontWeight: 500 }}>/ {limit}</span>
            </div>
            <div style={{ fontSize: 9, color: "#94a3b8", letterSpacing: 0.8 }}>USED THIS SET</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: 10, color: "#94a3b8", letterSpacing: 1.3, marginBottom: 5 }}>LATEST SUBSTITUTIONS</div>
        {records.length === 0 ? (
          <div style={{ fontSize: 12, color: "#64748b", padding: "4px 0" }}>No regular substitutions yet.</div>
        ) : (
          <div style={{ display: "grid", gap: 5 }}>
            {records.map((record, index) => (
              <div key={`${record.set}-${record.team}-${record.outgoingId}-${record.incomingId}-${index}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "6px 9px", borderRadius: 7, background: index === 0 ? "#172554" : "#1e293b", borderLeft: `3px solid ${colors[record.team]}` }}>
                <span style={{ fontSize: 11, color: "#cbd5e1", minWidth: 0, overflowWrap: "anywhere" }}>{match.names[record.team]} · Set {record.set}</span>
                <strong style={{ fontSize: 12, color: "#f8fafc", textAlign: "right", whiteSpace: "nowrap" }}>
                  {record.incoming} IN <span style={{ color: "#64748b" }}>·</span> {record.outgoing} OUT
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  ), document.body);
}

function SetHistory({ match, colors }) {
  return (
    <div style={{ marginTop: 32 }}>
      <h3 style={{ marginBottom: 12 }}>Set history</h3>
      {match.setHistory.length === 0 ? (
        <div style={{ color: "#cbd5e1" }}>No sets finished yet.</div>
      ) : (
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          {match.setHistory.map((s) => (
            <div
              key={s.set}
              style={{
                background: CARD_BG,
                borderRadius: 10,
                padding: "10px 16px",
                borderBottom: `3px solid ${colors[s.winner]}`,
              }}
            >
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Set {s.set}</div>
              <div style={{ fontSize: 22, fontWeight: "bold" }}>
                {s.points[0]} – {s.points[1]}
              </div>
              <div style={{ fontSize: 12 }}>{match.names[s.winner]}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MatchPage({ match, dispatch, colors, liberoColor }) {
  const [selection, setSelection] = useState(null); // { team, kind: "court" | "reserve" | "libero", index }

  // A half-finished substitution is cancelled whenever the game moves on.
  const p0 = match.points[0];
  const p1 = match.points[1];
  const timeoutOn = match.activeTimeout !== null;
  useEffect(() => {
    setSelection(null);
  }, [p0, p1, match.currentSet, timeoutOn]);

  // Tap two tiles of the same team to swap them.
  const pick = (next) => {
    const { team, kind, index } = next;
    const lib = match.libero[team];
    const registeredLiberos = match.liberoOptions?.[team] || (lib ? [lib] : []);

    // Tapping whichever registered libero is on court sends them off again.
    if (kind === "court" && registeredLiberos.some((p) => p.id === match.lineups[team][index]?.id) && match.liberoCover[team]) {
      dispatch({ type: "LIBERO_OUT", team });
      setSelection(null);
      return;
    }

    if (!selection || selection.team !== team) {
      setSelection(next);
      return;
    }

    if (selection.kind === kind) {
      const same = kind === "libero" ? selection.liberoId === next.liberoId : selection.index === index;
      setSelection(same ? null : next);
      return;
    }

    const kinds = [selection.kind, kind];
    const courtPick = selection.kind === "court" ? selection : next;

    if (kinds.includes("libero")) {
      if (!kinds.includes("court")) {
        setSelection(next); // libero + reserve is not a valid pair
        return;
      }
      if (canLiberoEnter(match, team, courtPick.index)) {
        const liberoId = (selection.kind === "libero" ? selection : next).liberoId;
        dispatch({ type: "LIBERO_IN", team, courtIndex: courtPick.index, liberoId });
        setSelection(null);
      }
      return; // illegal spot (front row or serving position): keep the selection
    }

    const reservePick = selection.kind === "reserve" ? selection : next;
    dispatch({
      type: "SUBSTITUTE",
      team,
      courtIndex: courtPick.index,
      reserveIndex: reservePick.index,
    });
    setSelection(null);
  };

  const finished = match.winner !== null;
  const cannotUndo = match.history.length === 0 || !!match.activeTimeout;

  return (
    <div style={{ padding: "24px 24px calc(34vh + 24px)", maxWidth: 1440, margin: "0 auto" }}>
      <h1 style={{ marginBottom: 8 }}>Love at First Spike</h1>

      {finished ? (
        <h2 style={{ marginBottom: 24 }}>
          🏆 {match.names[match.winner]} wins {match.sets[match.winner]}–
          {match.sets[1 - match.winner]}
        </h2>
      ) : (
        <div style={{ marginBottom: 24, color: "#cbd5e1" }}>
          Best of {match.rules.bestOf} ·{" "}
          {isDecidingSet(match) ? "Deciding set" : `Set ${match.currentSet}`} ·
          first to {pointsToWin(match)}, win by {match.rules.minLead}
        </div>
      )}

      <LiveSubstitutionTracker match={match} colors={colors} />

      <MatchCutscene match={match}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
            alignItems: "start",
            justifyContent: "stretch",
            gap: "clamp(6px, 1.5vw, 16px)",
            width: "100%",
            minWidth: 0,
            maxWidth: "100%",
            boxSizing: "border-box",
          }}
        >
          <TeamCard
          team={0}
          match={match}
          dispatch={dispatch}
          selection={selection}
          onPick={pick}
          colors={colors}
          liberoColor={liberoColor}
        />
        <TeamCard
          team={1}
          match={match}
          dispatch={dispatch}
          selection={selection}
          onPick={pick}
                    colors={colors}
          liberoColor={liberoColor}
        />
        </div>
      </MatchCutscene>

      <MatchControls match={match} dispatch={dispatch} colors={colors} />

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 12,
          marginTop: 32,
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => dispatch({ type: "UNDO" })}
          disabled={cannotUndo}
          style={{
            padding: "10px 24px",
            borderRadius: 8,
            border: "1px solid #64748b",
            background: "transparent",
            color: "white",
            cursor: cannotUndo ? "not-allowed" : "pointer",
            opacity: cannotUndo ? 0.4 : 1,
          }}
        >
          ↶ Undo
        </button>
        <button
          onClick={() => {
            if (
              window.confirm(
                "Go back to setup? The current match will be cleared.",
              )
            ) {
              dispatch({ type: "RESET" });
            }
          }}
          style={{
            padding: "10px 24px",
            borderRadius: 8,
            border: "1px solid #64748b",
            background: "transparent",
            color: "white",
            cursor: "pointer",
          }}
        >
          ← Back to setup
        </button>
      </div>

      <SetHistory match={match} colors={colors} />
      <SubstitutionReport match={match} colors={colors} />

      <MatchAlerts match={match} dispatch={dispatch} colors={colors} />
      <TimeoutOverlay match={match} dispatch={dispatch} colors={colors} />
    </div>
  );
}

function MainMenu({ onPortal, onQuickMatch, onDemo, onBack }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom, #0f172a, #172554)",
        color: "white",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h1 style={{ fontSize: "clamp(2rem, 6vw, 3.5rem)", fontWeight: 900 }}>
        LOVE AT FIRST SPIKE
      </h1>

      <p style={{ color: "#cbd5e1", marginBottom: "40px" }}>
        Your volleyball journey starts here.
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "20px",
          width: "100%",
          maxWidth: "700px",
        }}
      >
        <button
          onClick={onPortal}
          style={{
            flex: "1 1 250px",
            padding: "30px 20px",
            borderRadius: "18px",
            border: "2px solid #38bdf8",
            background: "#075985",
            color: "white",
            cursor: "pointer",
            fontSize: "20px",
            fontWeight: "bold",
          }}
        >
          🏐 Tournament Portal
          <div style={{ fontSize: "13px", marginTop: "10px" }}>
            Register, manage players and host tournaments
          </div>
        </button>

        <button
          onClick={onQuickMatch}
          style={{
            flex: "1 1 250px",
            padding: "30px 20px",
            borderRadius: "18px",
            border: "2px solid #fb923c",
            background: "#9a3412",
            color: "white",
            cursor: "pointer",
            fontSize: "20px",
            fontWeight: "bold",
          }}
        >
          ⚡ Quick Match
          <div style={{ fontSize: "13px", marginTop: "10px" }}>
            Start a volleyball match directly
          </div>
        </button>
        <button
          onClick={onDemo}
          style={{
            flex: "1 1 250px",
            padding: "30px 20px",
            borderRadius: "18px",
            border: "2px solid #facc15",
            background: "#854d0e",
            color: "white",
            cursor: "pointer",
            fontSize: "20px",
            fontWeight: "bold",
          }}
        >
          🎬 Demo Mode
          <div style={{ fontSize: "13px", marginTop: "10px" }}>
            Try a ready-made tournament: 4 teams, 7 players each
          </div>
        </button>
      </div>

      <button
        onClick={onBack}
        style={{
          marginTop: "35px",
          padding: "10px 20px",
          border: "1px solid #64748b",
          borderRadius: "10px",
          background: "transparent",
          color: "#cbd5e1",
          cursor: "pointer",
        }}
      >
        ← Back to Welcome
      </button>
    </main>
  );
}

const LAUNCHED_KEY = "lafs.launchedMatch";
// Real data and Demo Mode data live in separate localStorage namespaces.
const NAMESPACES = { real: "lafs", demo: "lafs.demo" };

function loadLaunched() {
  try {
    return JSON.parse(localStorage.getItem(LAUNCHED_KEY)) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [match, dispatch] = useReducer(reducer, null, loadMatch);
  const [screen, setScreen] = useState("welcome"); // welcome | menu | portal | demo | game
  // Which tournament match is loaded in the engine, so its result can be saved afterwards.
  const [launched, setLaunched] = useState(loadLaunched); // { tournamentId, matchId, mode } | null
  const [demoKey, setDemoKey] = useState(0); // bump to reload Demo Mode after a reset
  const [teamColors, setTeamColors] = useState(loadTeamColors);
  const liberoColor = getLiberoColor(teamColors);

  const changeTeamColor = (team, color) => {
    setTeamColors((current) =>
      current.map((existing, index) => (index === team ? color : existing)),
    );
  };

  useEffect(() => {
    try {
      localStorage.setItem(TEAM_COLORS_KEY, JSON.stringify(teamColors));
    } catch {
      /* storage unavailable: keep colors for this session */
    }
  }, [teamColors]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(match));
    } catch {
      /* storage full or blocked: ignore */
    }
  }, [match]);

  useEffect(() => {
    try {
      if (launched)
        localStorage.setItem(LAUNCHED_KEY, JSON.stringify(launched));
      else localStorage.removeItem(LAUNCHED_KEY);
    } catch {
      /* ignore */
    }
  }, [launched]);

  const inProgress = match.started && match.winner === null;

  // Open the real portal or Demo Mode. The namespace must be set before either one loads.
  const openMode = (mode) => {
    db.setNamespace(NAMESPACES[mode]);
    setScreen(mode === "demo" ? "demo" : "portal");
  };

  // Launch a scheduled tournament match from the Host dashboard.
  const launchTournamentMatch = (tournament, tMatch) => {
    const mode = db.isDemoNamespace() ? "demo" : "real";
    if (
      launched?.matchId === tMatch.id &&
      launched.mode === mode &&
      inProgress
    ) {
      setScreen("game"); // the same match is still running: just resume it
      return;
    }
    if (
      inProgress &&
      !window.confirm(
        "A match is already in progress. Replace it with this one?",
      )
    )
      return;
    dispatch({
      type: "LOAD_MATCH",
      match: buildEngineMatch(tournament, tMatch, db.profilesById()),
    });
    dispatch({ type: "AUTO_FILL", team: 0 }); // start with the first six players on court
    dispatch({ type: "AUTO_FILL", team: 1 });
    setLaunched({ tournamentId: tournament.id, matchId: tMatch.id, mode });
    setScreen("game");
  };

  // Quick match = the engine on its own, with no tournament attached.
  const quickMatch = () => {
    if (launched) {
      if (
        inProgress &&
        !window.confirm(
          "A tournament match is in progress. Start a blank quick match instead?",
        )
      )
        return;
      dispatch({ type: "LOAD_MATCH", match: createMatch() });
      setLaunched(null);
    }
    setScreen("game");
  };

  const leaveGame = () => {
    if (launched) {
      const mode = launched.mode ?? "real";
      db.setNamespace(NAMESPACES[mode]); // save into the data the match came from
      if (match.winner !== null) {
        db.recordMatchResult(launched.tournamentId, launched.matchId, match);
        setLaunched(null);
      }
      setScreen(mode === "demo" ? "demo" : "portal");
    } else {
      setScreen("menu");
    }
  };

  return (
    <>
      <style>{CSS}</style>

      {screen === "welcome" && (
        <WelcomeScreen onBegin={() => setScreen("menu")} />
      )}

      {screen === "menu" && (
        <MainMenu
          onPortal={() => openMode("real")}
          onDemo={() => openMode("demo")}
          onQuickMatch={quickMatch}
          onBack={() => setScreen("welcome")}
        />
      )}

      {screen === "portal" && (
        <Portal
          onQuickMatch={quickMatch}
          onLaunchMatch={launchTournamentMatch}
          onBackToWelcome={() => setScreen("welcome")}
        />
      )}

      {screen === "demo" && (
        <Portal
          key={demoKey}
          demo
          onDemoReset={() => setDemoKey((k) => k + 1)}
          onQuickMatch={quickMatch}
          onLaunchMatch={launchTournamentMatch}
          onBackToWelcome={() => setScreen("menu")}
        />
      )}

      {screen === "game" && (
        <>
          <div className="sticky top-0 z-[60] border-b border-white/10 bg-court-950/95 px-3 py-2 text-left backdrop-blur">
            <button
              type="button"
              onClick={leaveGame}
              className="cursor-pointer rounded-full border border-white/25 bg-court-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-court-700"
            >
              ← {launched ? "Dashboard" : "Menu"}
              {launched && match.winner !== null ? " (save result)" : ""}
            </button>
          </div>
          {match.started ? (
            <MatchPage match={match} dispatch={dispatch} colors={teamColors} liberoColor={liberoColor} />
          ) : (
            <SetupPage match={match} dispatch={dispatch} colors={teamColors} onColorChange={changeTeamColor} />
          )}
        </>
      )}
    </>
  );
}




