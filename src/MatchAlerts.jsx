// src/MatchAlerts.jsx
// Service-order check and side-switch alerts for the match screen.
// A slim bar stays at the top of the screen: it shows who should be serving and has a
// "Check server" button. Warnings (service-order fault, switch sides) appear under it.
import { useEffect, useState } from "react";
import { getWarnings } from "./matchEngine.js";

const BAR_HEIGHT = 48;
const FALLBACK_COLORS = ["#f97316", "#38bdf8"];

const buttonStyle = {
  padding: "6px 14px",
  borderRadius: 8,
  border: "1px solid #64748b",
  background: "transparent",
  color: "white",
  cursor: "pointer",
  fontSize: 14,
};

// Black or white text, whichever reads better on this color.
function readableText(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  if (Number.isNaN(n)) return "#0f172a";
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#0f172a" : "#ffffff";
}

export default function MatchAlerts({ match, dispatch, colors }) {
  const teamColors =
    Array.isArray(colors) && colors.length === 2 ? colors : FALLBACK_COLORS;
  const [picking, setPicking] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const visible =
    match.started && match.winner === null && !match.activeTimeout;
  const serving = match.serving;
  const lineup = match.lineups[serving] || [];
  const server = lineup[0];
  const color = teamColors[serving];

  // Keep the page clear of the fixed bar.
  useEffect(() => {
    if (!visible) return undefined;
    const root = document.getElementById("root");
    if (!root) return undefined;
    const previous = root.style.paddingTop;
    root.style.paddingTop = `${BAR_HEIGHT}px`;
    return () => {
      root.style.paddingTop = previous;
    };
  }, [visible]);

  // A half-finished check is cancelled whenever the game moves on.
  useEffect(() => {
    setPicking(false);
    setConfirmed(false);
  }, [match.points[0], match.points[1], match.currentSet, serving]);

  useEffect(() => {
    if (!confirmed) return undefined;
    const timer = setTimeout(() => setConfirmed(false), 2000);
    return () => clearTimeout(timer);
  }, [confirmed]);

  if (!visible || !server) return null;

  const warnings = getWarnings(match).filter((w) => w.level === "alert");

  const report = (player) => {
    dispatch({ type: "REPORT_SERVER", playerId: player.id });
    setPicking(false);
    if (player.id === server.id) setConfirmed(true);
  };

  return (
    <>
      <div
        role="status"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: BAR_HEIGHT,
          zIndex: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: "0 12px",
          background: "rgba(15, 23, 42, 0.96)",
          borderBottom: `2px solid ${color}`,
          fontSize: 14,
          overflow: "hidden",
        }}
      >
        <span>ðŸ</span>
        <span
          style={{
            color: "#cbd5e1",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            minWidth: 0,
          }}
        >
          {match.names[serving]} serves:
        </span>
        <span
          style={{
            background: color,
            color: readableText(color),
            fontWeight: 800,
            borderRadius: 999,
            padding: "2px 12px",
            whiteSpace: "nowrap",
          }}
        >
          {server.label}
        </span>
        {confirmed && (
          <span style={{ color: "#86efac", whiteSpace: "nowrap" }}>
            âœ“ correct server
          </span>
        )}
        <button
          type="button"
          onClick={() => setPicking((open) => !open)}
          style={{ ...buttonStyle, whiteSpace: "nowrap" }}
        >
          Check server
        </button>
      </div>

      {warnings.length > 0 && (
        <div
          style={{
            position: "fixed",
            top: BAR_HEIGHT + 8,
            left: "50%",
            transform: "translateX(-50%)",
            width: "min(94vw, 560px)",
            zIndex: 39,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {warnings.map((w) => {
            const isService = w.id === "service";
            const fault = match.serviceFault;
            return (
              <div
                key={w.id}
                role="alert"
                style={{
                  background: isService ? "#7f1d1d" : "#78350f",
                  border: `1px solid ${isService ? "#f87171" : "#fbbf24"}`,
                  borderRadius: 12,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  textAlign: "left",
                }}
              >
                <div style={{ fontWeight: 600, minWidth: 0 }}>
                  {isService ? "âš ï¸" : "ðŸ”„"} {w.text}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {isService && fault && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: "POINT", team: 1 - fault.team })
                      }
                      style={buttonStyle}
                    >
                      Award point to {match.names[1 - fault.team]}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "DISMISS_ALERT",
                        kind: isService ? "service" : "switch",
                      })
                    }
                    style={buttonStyle}
                  >
                    {isService ? "Dismiss" : "Done"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {picking && (
        <div
          style={{
            position: "fixed",
            top: BAR_HEIGHT + 8,
            left: "50%",
            transform: "translateX(-50%)",
            width: "min(92vw, 420px)",
            zIndex: 41,
            background: "#1e293b",
            borderRadius: 14,
            padding: 16,
            border: `1px solid ${color}`,
            boxShadow: "0 12px 40px rgba(0, 0, 0, 0.5)",
            textAlign: "left",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            Who actually served?
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12 }}>
            Tap the player who served for {match.names[serving]}. The player in
            position 1 should serve.
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {lineup.map((player, index) => (
              <button
                key={player.id}
                type="button"
                onClick={() => report(player)}
                style={{
                  ...buttonStyle,
                  padding: "10px 6px",
                  border:
                    index === 0 ? `2px solid ${color}` : "1px solid #64748b",
                }}
              >
                <div style={{ fontSize: 11, color: "#94a3b8" }}>
                  Pos {index + 1}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    overflowWrap: "anywhere",
                  }}
                >
                  {player.label}
                </div>
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12, textAlign: "right" }}>
            <button
              type="button"
              onClick={() => setPicking(false)}
              style={buttonStyle}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}