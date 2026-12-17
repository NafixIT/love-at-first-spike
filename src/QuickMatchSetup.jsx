import { useState } from "react";
import { setupProblems, parseRoster } from "./matchEngine.js";

/**
 * Multi-step Quick Match setup.
 * The existing RulesCard and TeamSetup components are passed in from App.jsx,
 * so the match engine and its reducer actions remain unchanged.
 */
export default function QuickMatchSetup({
  match,
  dispatch,
  RulesCard,
  TeamSetup,
}) {
  const [step, setStep] = useState(0);
  const teamProblems = setupProblems(match);
  const ready = teamProblems.every((items) => items.length === 0);
  const steps = [
    { label: "Welcome", eyebrow: "READY TO PLAY?" },
    { label: "Rules", eyebrow: "MATCH FORMAT" },
    { label: match.names[0] || "Team A", eyebrow: "TEAM 01" },
    { label: match.names[1] || "Team B", eyebrow: "TEAM 02" },
    { label: "Match review", eyebrow: "FINAL CHECK" },
  ];

  const accent = ["#fb923c", "#38bdf8"];
  const rosterFor = (team) =>
    String(match.setup.rosterText[team] || "")
      .split(/[,;\n]+/)
      .map((player) => player.trim())
      .filter(Boolean);

  const goNext = () => setStep((current) => Math.min(4, current + 1));
  const goBack = () => setStep((current) => Math.max(0, current - 1));

  return (
    <main className="quick-setup">
      <div className="quick-setup__glow quick-setup__glow--one" />
      <div className="quick-setup__glow quick-setup__glow--two" />
      <div className="quick-setup__court" />

      <div className="quick-setup__content">
        <header className="quick-setup__top">
          <div className="quick-setup__brand">
            <span className="quick-setup__ball">🏐</span>
            <span>LOVE AT FIRST SPIKE</span>
          </div>
          <span className="quick-setup__counter">
            STEP {step + 1} <span>/</span> {steps.length}
          </span>
        </header>

        <nav className="quick-setup__progress" aria-label="Setup progress">
          {steps.map((item, index) => (
            <button
              type="button"
              key={item.eyebrow}
              className={`quick-setup__progress-step ${
                index <= step ? "is-active" : ""
              } ${index === step ? "is-current" : ""}`}
              onClick={() => {
                if (index < step) setStep(index);
              }}
              disabled={index >= step}
              aria-current={index === step ? "step" : undefined}
              title={item.label}
            >
              <span className="quick-setup__progress-dot">
                {index < step ? "✓" : String(index + 1).padStart(2, "0")}
              </span>
              <span className="quick-setup__progress-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <section className="quick-setup__panel">
          {step === 0 && (
            <div className="quick-setup__intro">
              <div className="quick-setup__intro-copy">
                <p className="quick-setup__eyebrow">YOUR COURT. YOUR RULES.</p>
                <h1>
                  Every rally
                  <br />
                  <span>starts here.</span>
                </h1>
                <p className="quick-setup__description">
                  Build your match in a few quick steps. Set the format, name
                  your teams, choose your starting six, and get ready to play.
                </p>
                <div className="quick-setup__intro-tags">
                  <span>01 / Match rules</span>
                  <span>02 / Team lineups</span>
                  <span>03 / First serve</span>
                </div>
                <button
                  type="button"
                  className="quick-setup__primary"
                  onClick={goNext}
                >
                  SET UP MATCH <span>↗</span>
                </button>
              </div>
              <div className="quick-setup__hero-art" aria-hidden="true">
                <div className="quick-setup__arena-ring" />
                <div className="quick-setup__hero-ball">🏐</div>
                <div className="quick-setup__hero-caption">
                  <span>THE NEXT POINT</span>
                  <strong>IS YOURS.</strong>
                </div>
                <div className="quick-setup__hero-number">01</div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="quick-setup__step">
              <p className="quick-setup__eyebrow">{steps[step].eyebrow}</p>
              <h1 className="quick-setup__heading">Set the ground rules.</h1>
              <p className="quick-setup__description">
                Choose the match format and timeout settings before the first
                whistle.
              </p>
              <div className="quick-setup__component">
                <RulesCard match={match} dispatch={dispatch} />
              </div>
            </div>
          )}

          {(step === 2 || step === 3) && (
            <div className="quick-setup__step">
              <p className="quick-setup__eyebrow">{steps[step].eyebrow}</p>
              <h1 className="quick-setup__heading">
                {step === 2 ? "Who's on your side?" : "Meet your opponents."}
              </h1>
              <p className="quick-setup__description">
                Add the roster, choose a libero if you have one, set the
                starting six, and select who serves first.
              </p>
              <div className="quick-setup__component">
                <TeamSetup
                  team={step - 2}
                  match={match}
                  dispatch={dispatch}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="quick-setup__step">
              <p className="quick-setup__eyebrow">{steps[step].eyebrow}</p>
              <h1 className="quick-setup__heading">Check your lineups.</h1>
              <p className="quick-setup__description">
                One last look before the match begins.
              </p>

              <div className="quick-setup__review-grid">
                {[0, 1].map((team) => {
                  const roster = rosterFor(team);
                  const lineup = match.setup.court[team];
                  return (
                    <article
                      className="quick-setup__review-card"
                      key={team}
                      style={{ "--team-accent": accent[team] }}
                    >
                      <div className="quick-setup__review-team">
                        <span className="quick-setup__team-mark">
                          {team === 0 ? "A" : "B"}
                        </span>
                        <div>
                          <p>TEAM {team === 0 ? "01" : "02"}</p>
                          <h2>{match.names[team] || `Team ${team + 1}`}</h2>
                        </div>
                        {match.serving === team && (
                          <span className="quick-setup__serving">🏐 SERVES</span>
                        )}
                      </div>

                      <div className="quick-setup__review-meta">
                        <span>{roster.length} PLAYERS</span>
                        <span>{match.setup.libero[team] ? `LIBERO ${match.setup.libero[team]}` : "NO LIBERO"}</span>
                      </div>

                      <div className="quick-setup__lineup">
                        {[
                          [4, 3, 2],
                          [5, 6, 1],
                        ].map((row, rowIndex) => (
                          <div className="quick-setup__lineup-row" key={rowIndex}>
                            {row.map((position) => (
                              <div className="quick-setup__position" key={position}>
                                <small>POS {position}</small>
                                <strong>{lineup[position - 1] || "—"}</strong>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>

                      <div className="quick-setup__roster-list">
                        {roster.map((player, index) => (
                          <span key={`${player}-${index}`}>{player}</span>
                        ))}
                      </div>

                      {teamProblems[team].length > 0 && (
                        <ul className="quick-setup__issues">
                          {teamProblems[team].map((issue) => (
                            <li key={issue}>{issue}</li>
                          ))}
                        </ul>
                      )}
                      {teamProblems[team].length === 0 && (
                        <p className="quick-setup__ready">✓ LINEUP READY</p>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="quick-setup__rules-summary">
                <span>BEST OF {match.rules.bestOf}</span>
                <span>{match.rules.setPoints} POINT SETS</span>
                <span>{match.rules.timeoutsPerSet} TIMEOUTS / SET</span>
              </div>

              {!ready && (
                <p className="quick-setup__warning">
                  Complete both team setups before starting the match.
                </p>
              )}
            </div>
          )}
        </section>

        <footer className="quick-setup__footer">
          <button
            type="button"
            className="quick-setup__back"
            onClick={goBack}
            disabled={step === 0}
          >
            ← BACK
          </button>

          <span className="quick-setup__footer-note">
            {step === 4 ? "ALL SET? LET'S PLAY." : "YOUR SETUP IS SAVED AS YOU GO."}
          </span>

          {step < 4 ? (
            <button
              type="button"
              className="quick-setup__primary quick-setup__next"
              onClick={goNext}
            >
              CONTINUE <span>→</span>
            </button>
          ) : (
            <button
              type="button"
              className="quick-setup__primary quick-setup__next"
              disabled={!ready}
              onClick={() => dispatch({ type: "START_MATCH" })}
            >
              START MATCH <span>↗</span>
            </button>
          )}
        </footer>
      </div>

      <style>{`
        .quick-setup {
          --setup-ink: #f8fafc;
          --setup-muted: #a9b7ca;
          position: relative;
          min-height: calc(100vh - 48px);
          overflow: hidden;
          isolation: isolate;
          color: var(--setup-ink);
          background:
            radial-gradient(ellipse at 50% 105%, rgba(14, 116, 144, .22), transparent 42%),
            linear-gradient(135deg, #050b17 0%, #0a1830 54%, #07101f 100%);
          font-family: inherit;
        }
        .quick-setup__glow {
          position: absolute;
          z-index: -1;
          width: 38rem;
          height: 38rem;
          border-radius: 50%;
          filter: blur(90px);
          opacity: .18;
          pointer-events: none;
        }
        .quick-setup__glow--one { top: -25rem; left: -12rem; background: #f97316; }
        .quick-setup__glow--two { right: -18rem; bottom: -22rem; background: #0ea5e9; }
        .quick-setup__court {
          position: absolute;
          z-index: -1;
          left: 50%;
          bottom: -24rem;
          width: min(1100px, 110vw);
          height: 45rem;
          border: 2px solid rgba(148, 205, 235, .12);
          border-radius: 48%;
          transform: translateX(-50%) perspective(500px) rotateX(58deg);
          box-shadow: 0 0 0 42px rgba(148,205,235,.025), 0 0 0 84px rgba(148,205,235,.02);
          background: linear-gradient(180deg, rgba(14,116,144,.08), transparent);
          pointer-events: none;
        }
        .quick-setup__content { position: relative; width: min(1120px, 100%); margin: 0 auto; padding: 24px clamp(16px, 4vw, 44px) 30px; }
        .quick-setup__top, .quick-setup__brand, .quick-setup__footer, .quick-setup__review-team, .quick-setup__review-meta, .quick-setup__rules-summary { display: flex; align-items: center; }
        .quick-setup__top, .quick-setup__footer { justify-content: space-between; gap: 16px; }
        .quick-setup__brand { gap: 10px; font-size: 11px; font-weight: 900; letter-spacing: .2em; }
        .quick-setup__ball { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid rgba(255,255,255,.2); border-radius: 11px; background: rgba(255,255,255,.07); font-size: 18px; }
        .quick-setup__counter { color: #dbeafe; font-size: 11px; font-weight: 800; letter-spacing: .16em; }
        .quick-setup__counter span { color: #64748b; padding: 0 5px; }
        .quick-setup__progress { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 30px 0 22px; }
        .quick-setup__progress-step { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 0; border: 0; background: transparent; color: #718198; text-align: left; }
        .quick-setup__progress-step:disabled { cursor: default; }
        .quick-setup__progress-dot { display: grid; flex: 0 0 30px; width: 30px; height: 30px; place-items: center; border: 1px solid rgba(148,163,184,.3); border-radius: 50%; font-size: 10px; font-weight: 900; }
        .quick-setup__progress-label { overflow: hidden; font-size: 11px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }
        .quick-setup__progress-step.is-active { color: #e2e8f0; }
        .quick-setup__progress-step.is-active .quick-setup__progress-dot { border-color: #fb923c; background: #fb923c; color: #111827; }
        .quick-setup__progress-step.is-current .quick-setup__progress-dot { box-shadow: 0 0 0 5px rgba(251,146,60,.14); }
        .quick-setup__panel { min-height: 500px; padding: clamp(22px, 4vw, 46px); border: 1px solid rgba(148,163,184,.17); border-radius: 24px; background: linear-gradient(145deg, rgba(15,31,55,.91), rgba(7,17,33,.91)); box-shadow: 0 30px 90px rgba(0,0,0,.28); backdrop-filter: blur(14px); }
        .quick-setup__intro { display: grid; grid-template-columns: 1.05fr .95fr; align-items: center; gap: 24px; min-height: 410px; }
        .quick-setup__eyebrow { margin: 0 0 12px; color: #fb923c; font-size: 10px; font-weight: 900; letter-spacing: .24em; }
        .quick-setup__intro h1 { margin: 0; font-size: clamp(48px, 7vw, 82px); font-weight: 950; line-height: .96; letter-spacing: -.065em; }
        .quick-setup__intro h1 span { color: #fb923c; }
        .quick-setup__description { max-width: 570px; margin: 18px 0 0; color: var(--setup-muted); font-size: 14px; line-height: 1.75; }
        .quick-setup__intro-tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 24px 0; }
        .quick-setup__intro-tags span, .quick-setup__rules-summary span { padding: 8px 10px; border: 1px solid rgba(148,163,184,.17); border-radius: 999px; background: rgba(255,255,255,.035); color: #cbd5e1; font-size: 10px; font-weight: 800; letter-spacing: .06em; }
        .quick-setup__primary { display: inline-flex; align-items: center; justify-content: center; gap: 18px; min-height: 48px; padding: 0 22px; border: 0; border-radius: 10px; background: linear-gradient(100deg, #fb923c, #f97316); color: #171717; font-size: 11px; font-weight: 950; letter-spacing: .12em; cursor: pointer; box-shadow: 0 10px 30px rgba(249,115,22,.18); transition: transform .18s ease, filter .18s ease; }
        .quick-setup__primary:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
        .quick-setup__primary:disabled { cursor: not-allowed; opacity: .4; box-shadow: none; }
        .quick-setup__hero-art { position: relative; display: grid; min-height: 360px; place-items: center; overflow: hidden; border-radius: 18px; background: radial-gradient(ellipse at 50% 60%, rgba(14,165,233,.22), transparent 52%), linear-gradient(150deg, rgba(30,64,94,.5), rgba(5,12,24,.3)); }
        .quick-setup__arena-ring { position: absolute; width: 330px; height: 330px; border: 1px solid rgba(186,230,253,.23); border-radius: 50%; box-shadow: 0 0 0 24px rgba(186,230,253,.035), 0 0 0 55px rgba(186,230,253,.025), inset 0 0 50px rgba(14,165,233,.12); }
        .quick-setup__hero-ball { display: grid; width: 150px; height: 150px; place-items: center; border: 1px solid rgba(255,255,255,.35); border-radius: 50%; background: radial-gradient(circle at 35% 25%, rgba(255,255,255,.24), rgba(255,255,255,.04) 55%, rgba(0,0,0,.22)); font-size: 76px; filter: drop-shadow(0 22px 28px rgba(0,0,0,.4)); animation: setup-float 4s ease-in-out infinite; }
        .quick-setup__hero-caption { position: absolute; left: 24px; bottom: 24px; display: grid; gap: 4px; }
        .quick-setup__hero-caption span { color: #93c5fd; font-size: 9px; font-weight: 900; letter-spacing: .22em; }
        .quick-setup__hero-caption strong { font-size: 22px; letter-spacing: -.04em; }
        .quick-setup__hero-number { position: absolute; top: 14px; right: 22px; color: rgba(255,255,255,.1); font-size: 88px; font-weight: 950; letter-spacing: -.08em; }
        .quick-setup__step { max-width: 900px; margin: 0 auto; }
        .quick-setup__heading { margin: 0; font-size: clamp(30px, 4vw, 46px); font-weight: 950; letter-spacing: -.05em; line-height: 1.05; }
        .quick-setup__component { display: flex; justify-content: center; margin-top: 28px; }
        .quick-setup__review-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }
        .quick-setup__review-card { min-width: 0; padding: 18px; border: 1px solid color-mix(in srgb, var(--team-accent) 35%, transparent); border-top: 3px solid var(--team-accent); border-radius: 16px; background: rgba(255,255,255,.035); }
        .quick-setup__review-team { gap: 12px; }
        .quick-setup__team-mark { display: grid; width: 40px; height: 40px; flex: 0 0 40px; place-items: center; border-radius: 12px; background: var(--team-accent); color: #07111f; font-size: 18px; font-weight: 950; }
        .quick-setup__review-team p { margin: 0 0 3px; color: #94a3b8; font-size: 9px; font-weight: 900; letter-spacing: .16em; }
        .quick-setup__review-team h2 { margin: 0; overflow-wrap: anywhere; font-size: 18px; font-weight: 900; }
        .quick-setup__serving { margin-left: auto; color: #fde68a; font-size: 9px; font-weight: 900; white-space: nowrap; }
        .quick-setup__review-meta { flex-wrap: wrap; justify-content: space-between; gap: 8px; margin: 18px 0 12px; color: #9fb0c5; font-size: 9px; font-weight: 900; letter-spacing: .08em; }
        .quick-setup__lineup { padding: 14px; border: 1px solid rgba(148,163,184,.16); border-radius: 12px; background: rgba(3,10,22,.45); }
        .quick-setup__lineup-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
        .quick-setup__lineup-row + .quick-setup__lineup-row { margin-top: 7px; }
        .quick-setup__position { display: grid; min-height: 58px; place-content: center; gap: 5px; border: 1px solid rgba(148,163,184,.14); border-radius: 8px; background: rgba(255,255,255,.04); text-align: center; }
        .quick-setup__position small { color: #8192aa; font-size: 8px; font-weight: 900; }
        .quick-setup__position strong { overflow: hidden; max-width: 100%; color: #f8fafc; font-size: 12px; text-overflow: ellipsis; }
        .quick-setup__roster-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
        .quick-setup__roster-list span { padding: 5px 8px; border-radius: 6px; background: rgba(148,163,184,.1); color: #cbd5e1; font-size: 10px; }
        .quick-setup__ready { margin: 12px 0 0; color: #86efac; font-size: 10px; font-weight: 900; letter-spacing: .1em; }
        .quick-setup__issues { margin: 12px 0 0; padding-left: 18px; color: #fca5a5; font-size: 11px; line-height: 1.6; }
        .quick-setup__rules-summary { flex-wrap: wrap; gap: 8px; margin-top: 18px; }
        .quick-setup__warning { margin: 16px 0 0; color: #fca5a5; font-size: 12px; }
        .quick-setup__footer { margin-top: 20px; }
        .quick-setup__back { min-height: 44px; padding: 0 12px; border: 1px solid rgba(148,163,184,.22); border-radius: 9px; background: rgba(255,255,255,.035); color: #cbd5e1; font-size: 10px; font-weight: 900; letter-spacing: .12em; cursor: pointer; }
        .quick-setup__back:disabled { opacity: 0; cursor: default; }
        .quick-setup__footer-note { color: #718198; font-size: 9px; font-weight: 800; letter-spacing: .14em; text-align: center; }
        .quick-setup__next { min-width: 150px; }
        @keyframes setup-float { 0%, 100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-12px) rotate(5deg); } }
        @media (max-width: 760px) {
          .quick-setup__content { padding-top: 16px; }
          .quick-setup__progress-label { display: none; }
          .quick-setup__progress-step { justify-content: center; }
          .quick-setup__intro { grid-template-columns: 1fr; }
          .quick-setup__intro-copy { padding: 12px 0; }
          .quick-setup__hero-art { min-height: 230px; }
          .quick-setup__arena-ring { width: 210px; height: 210px; }
          .quick-setup__hero-ball { width: 100px; height: 100px; font-size: 52px; }
          .quick-setup__panel { min-height: 0; padding: 22px 16px; border-radius: 18px; }
          .quick-setup__review-grid { grid-template-columns: 1fr; }
          .quick-setup__footer-note { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .quick-setup__hero-ball, .quick-setup__primary { animation: none !important; transition: none !important; }
        }
      `}</style>
    </main>
  );
}
