// The "wrapper" around the match engine: login, profiles, tournaments, then launch.
//   onQuickMatch()        -> open the match engine with whatever match is already loaded
//   onLaunchMatch(t, m)   -> open the match engine for a scheduled tournament match
//   demo / onDemoReset    -> Demo Mode (separate demo data, reset button)
import DesignShowcase from "./components/DesignShowcase.jsx";
import { useState } from "react";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import * as db from "./lib/db.js";
import AuthScreen from "./components/AuthScreen.jsx";
import ProfileForm from "./components/ProfileForm.jsx";
import TopBar from "./components/TopBar.jsx";
import { Modal } from "./components/ui.jsx";
import HostView from "./views/HostView.jsx";
import PlayerView from "./views/PlayerView.jsx";

export default function Portal(props) {
  const isShowcase =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("showcase") === "1";

  if (isShowcase) {
    return <DesignShowcase />;
  }

  return (
    <AuthProvider>
      <Gate {...props} />
    </AuthProvider>
  );
}

function Gate({
  onQuickMatch,
  onLaunchMatch,
  onBackToWelcome,
  demo,
  onDemoReset,
}) {
  const { ready, user } = useAuth();

  if (!ready) {
    return (
      <main className="lafs flex min-h-screen items-center justify-center bg-court-900 text-white">
        <div className="animate-bounce text-5xl">🏐</div>
      </main>
    );
  }
  if (!user)
    return (
      <AuthScreen
        onQuickMatch={onQuickMatch}
        onBackToWelcome={onBackToWelcome}
      />
    );
  return (
    <Dashboard
      onQuickMatch={onQuickMatch}
      onLaunchMatch={onLaunchMatch}
      onBackToWelcome={onBackToWelcome}
      demo={demo}
      onDemoReset={onDemoReset}
    />
  );
}

function Dashboard({
  onQuickMatch,
  onLaunchMatch,
  onBackToWelcome,
  demo,
  onDemoReset,
}) {
  const { user, profile, view, saveMyProfile, refresh } = useAuth();
  const [editing, setEditing] = useState(false);

  const resetDemo = async () => {
    if (demo) {
      if (
        !window.confirm(
          "Reset the demo tournament? All demo results and changes will be cleared.",
        )
      )
        return;
      await db.resetDemoData();
      onDemoReset();
      return;
    }
    if (
      !window.confirm(
        "Reset all demo data? Accounts and tournaments you created will be deleted.",
      )
    )
      return;
    await db.resetDemoData();
    db.clearSession();
    window.location.reload();
  };

  return (
    <div className="lafs min-h-screen bg-gradient-to-b from-court-950 via-court-900 to-court-800 text-white">
      <TopBar
        onQuickMatch={onQuickMatch}
        onEditProfile={() => setEditing(true)}
        onResetDemo={resetDemo}
        resetLabel={demo ? "Reset demo tournament" : "Reset all data"}
      />
      {demo && (
        <div className="bg-gold px-4 py-2 text-center text-xs font-black uppercase tracking-wide text-court-900">
          Demo mode · separate from your real data · 4 teams × 7 players
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <button
          onClick={onBackToWelcome}
          className="mb-5 rounded-lg border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/10"
        >
          {demo ? "← Exit demo" : "← Back to Welcome"}
        </button>
        <p className="mb-4 text-sm text-white/60">
          {view === "host" ? "Host View" : "Player View"} · {user.displayName}
        </p>
        {view === "host" ? (
          <HostView onLaunch={onLaunchMatch} />
        ) : (
          <PlayerView onEditProfile={() => setEditing(true)} />
        )}
      </main>

      {editing && (
        <Modal title="Edit player profile" onClose={() => setEditing(false)}>
          <ProfileForm
            initial={profile}
            defaultName={user.displayName}
            onSubmit={(p) => {
              saveMyProfile(p);
              refresh();
              setEditing(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}