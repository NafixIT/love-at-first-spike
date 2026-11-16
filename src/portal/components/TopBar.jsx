import { useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import { Logo } from "./ui.jsx";

export default function TopBar({
  onQuickMatch,
  onEditProfile,
  onResetDemo,
  resetLabel = "Reset demo data",
}) {
  const { user, view, switchView, isHybrid, isPlayer, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-court-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <div className="flex items-center gap-2">
          {isHybrid && (
            <div className="hidden rounded-xl bg-white/10 p-1 sm:flex">
              <ViewToggle view={view} onChange={switchView} />
            </div>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex h-10 items-center gap-2 rounded-xl bg-white/10 px-3 text-sm font-bold text-white hover:bg-white/20"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <span className="max-w-[7rem] truncate">{user.displayName}</span>
              <span aria-hidden>▾</span>
            </button>
            {open && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl bg-white py-1 text-sm text-court-900 shadow-2xl"
              >
                {isPlayer && (
                  <MenuItem
                    onClick={() => {
                      setOpen(false);
                      onEditProfile();
                    }}
                  >
                    Edit my player profile
                  </MenuItem>
                )}
                <MenuItem
                  onClick={() => {
                    setOpen(false);
                    onQuickMatch();
                  }}
                >
                  Quick match (no tournament)
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setOpen(false);
                    onResetDemo();
                  }}
                >
                  {resetLabel}
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                  danger
                >
                  Log out
                </MenuItem>
              </div>
            )}
          </div>
        </div>
      </div>
      {isHybrid && (
        <div className="px-4 pb-3 sm:hidden">
          <div className="grid grid-cols-2 rounded-xl bg-white/10 p-1">
            <ViewToggle view={view} onChange={switchView} />
          </div>
        </div>
      )}
    </header>
  );
}

function ViewToggle({ view, onChange }) {
  return (
    <>
      {[
        ["host", "Host View"],
        ["player", "Player View"],
      ].map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`rounded-lg px-3 py-1.5 text-sm font-black uppercase tracking-wide transition ${
            view === id
              ? "bg-gold text-court-900"
              : "text-white/70 hover:text-white"
          }`}
        >
          {label}
        </button>
      ))}
    </>
  );
}

function MenuItem({ danger, ...props }) {
  return (
    <button
      type="button"
      role="menuitem"
      {...props}
      className={`block w-full px-4 py-2.5 text-left font-semibold hover:bg-court-900/5 ${danger ? "text-crimson" : ""}`}
    />
  );
}
