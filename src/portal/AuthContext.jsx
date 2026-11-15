import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as db from "./lib/db.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const hasRole = (user, role) => !!user && user.roles.includes(role);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState(null);
  const [view, setView] = useState("player"); // "host" | "player"
  const [tick, setTick] = useState(0); // bump to re-read the database after a change

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  // First load: create demo data if the database is empty, then restore the saved session.
  useEffect(() => {
    let alive = true;
    (async () => {
      await db.ensureSeeded();
      const s = db.getSession();
      const u = s && db.getUser(s.userId);
      if (alive) {
        if (u) {
          setUserId(u.id);
          setView(s.view === "host" && hasRole(u, "host") ? "host" : hasRole(u, "player") ? "player" : "host");
        }
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const user = useMemo(() => (userId ? db.getUser(userId) : null), [userId, tick]);
  const profile = useMemo(() => (userId ? db.getProfile(userId) : null), [userId, tick]);

  const startSession = (u) => {
    const v = hasRole(u, "host") ? "host" : "player";
    setUserId(u.id);
    setView(v);
    db.setSession({ userId: u.id, view: v });
  };

  const login = async (phone, password) => {
    const res = await db.verifyLogin(phone, password);
    if (res.ok) startSession(res.user);
    return res;
  };

  // Creates the account (and the player profile when the user plays) in one go.
  const signup = async ({ phone, password, displayName, roles, profile: newProfile }) => {
    const res = await db.createUser({ phone, password, displayName, roles });
    if (!res.ok) return res;
    if (roles.includes("player") && newProfile) db.saveProfile({ ...newProfile, userId: res.user.id });
    startSession(res.user);
    return res;
  };

  const logout = () => {
    db.clearSession();
    setUserId(null);
  };

  const switchView = (v) => {
    if (v === "host" && !hasRole(user, "host")) return;
    if (v === "player" && !hasRole(user, "player")) return;
    setView(v);
    db.setSession({ userId, view: v });
  };

  const saveMyProfile = (data) => {
    db.saveProfile({ ...data, userId });
    refresh();
  };

  const value = {
    ready, user, profile, view, tick, refresh,
    isHost: hasRole(user, "host"),
    isPlayer: hasRole(user, "player"),
    isHybrid: hasRole(user, "host") && hasRole(user, "player"),
    login, signup, logout, switchView, saveMyProfile,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
