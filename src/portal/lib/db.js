// A tiny "database" on top of localStorage. Every function here is the only place that
// touches storage, so you can later replace the bodies with Firebase / Supabase calls
// and keep the rest of the app unchanged.
//
// Tables (see portal/SCHEMA.md): users, profiles, tournaments, registrations, session.
// NOTE: this is a MOCK for development. Passwords are salted + hashed in the browser, but
// anyone with access to the browser can read localStorage. Real login must run on a server.

// Storage namespace. The real app uses "lafs"; Demo Mode switches to "lafs.demo" so demo
// data is completely separate from real data (different localStorage keys).
let ns = "lafs";
export const setNamespace = (name) => {
  ns = name;
};
export const getNamespace = () => ns;
export const isDemoNamespace = () => ns === "lafs.demo";

const K = {
  get users() {
    return `${ns}.users`;
  },
  get profiles() {
    return `${ns}.playerProfiles`;
  },
  get tournaments() {
    return `${ns}.tournaments`;
  },
  get registrations() {
    return `${ns}.registrations`;
  },
  get session() {
    return `${ns}.session`;
  },
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: ignore */
  }
}

export const uid = (prefix) =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

// ---------- passwords ----------

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Very weak fallback for browsers without crypto.subtle (mock use only).
  let h = 5381;
  for (let i = 0; i < text.length; i++)
    h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `weak_${h}`;
}

// ---------- users ----------

export const listUsers = () => read(K.users, []);
export const getUser = (id) => listUsers().find((u) => u.id === id) ?? null;
export const findUserByPhone = (e164) =>
  listUsers().find((u) => u.phone === e164) ?? null;

export async function createUser({ phone, password, displayName, roles }) {
  if (findUserByPhone(phone))
    return {
      ok: false,
      error: "That phone number already has an account. Log in instead.",
    };
  const salt = uid("salt");
  const user = {
    id: uid("u"),
    phone,
    displayName: displayName.trim(),
    roles, // ["player"], ["host"] or ["host", "player"]
    passwordSalt: salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  write(K.users, [...listUsers(), user]);
  return { ok: true, user };
}

export async function verifyLogin(phone, password) {
  const user = findUserByPhone(phone);
  if (!user) return { ok: false, error: "No account found for that number." };
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash)
    return { ok: false, error: "Wrong password." };
  return { ok: true, user };
}

export function updateUser(id, patch) {
  const users = listUsers().map((u) => (u.id === id ? { ...u, ...patch } : u));
  write(K.users, users);
  return users.find((u) => u.id === id) ?? null;
}

// ---------- session ----------

export const getSession = () => read(K.session, null); // { userId, view }
export const setSession = (s) => write(K.session, s);
export const clearSession = () => {
  try {
    localStorage.removeItem(K.session);
  } catch {
    /* ignore */
  }
};

// ---------- player profiles (one per user) ----------

export const listProfiles = () => read(K.profiles, []);
export const getProfile = (userId) =>
  listProfiles().find((p) => p.userId === userId) ?? null;

export function saveProfile(profile) {
  const next = { ...profile, updatedAt: new Date().toISOString() };
  const others = listProfiles().filter((p) => p.userId !== profile.userId);
  write(K.profiles, [...others, next]);
  return next;
}

export const profilesById = () =>
  Object.fromEntries(listProfiles().map((p) => [p.userId, p]));

// ---------- tournaments (matches live inside each tournament) ----------

export const listTournaments = () => read(K.tournaments, []);
export const getTournament = (id) =>
  listTournaments().find((t) => t.id === id) ?? null;

export function createTournament(hostId, data) {
  const t = {
    id: uid("t"),
    hostId,
    name: data.name.trim(),
    date: data.date,
    format: data.format,
    teamSize: data.teamSize,
    entryFee: data.entryFee.trim(),
    notes: data.notes.trim(),
    rules: { bestOf: Number(data.bestOf) || 3 },
    status: "open", // open = players can register, closed = registration finished
    createdAt: new Date().toISOString(),
    matches: [],
  };
  write(K.tournaments, [...listTournaments(), t]);
  return t;
}

export function updateTournament(id, patch) {
  const all = listTournaments().map((t) =>
    t.id === id ? { ...t, ...patch } : t,
  );
  write(K.tournaments, all);
  return all.find((t) => t.id === id) ?? null;
}

export function addMatch(tournamentId, match) {
  const t = getTournament(tournamentId);
  if (!t) return null;
  const full = {
    id: uid("m"),
    round: match.round || "",
    status: "scheduled", // scheduled | completed
    teams: match.teams, // [{ name, playerIds: [], guests: [] }, { ... }]
    result: null, // { winner: 0 | 1, sets: [a, b], setScores: [[25, 20], ...] }
  };
  return updateTournament(tournamentId, { matches: [...t.matches, full] });
}

export function deleteMatch(tournamentId, matchId) {
  const t = getTournament(tournamentId);
  if (!t) return null;
  return updateTournament(tournamentId, {
    matches: t.matches.filter((m) => m.id !== matchId),
  });
}

// Called when the host leaves a finished match in the engine.
export function recordMatchResult(tournamentId, matchId, engineMatch) {
  const t = getTournament(tournamentId);
  if (!t || engineMatch?.winner == null) return null;
  const result = {
    winner: engineMatch.winner,
    sets: [...engineMatch.sets],
    setScores: (engineMatch.setHistory || []).map((s) => [...s.points]),
  };
  return updateTournament(tournamentId, {
    matches: t.matches.map((m) =>
      m.id === matchId ? { ...m, status: "completed", result } : m,
    ),
  });
}

// ---------- registrations ----------

export const listRegistrations = (tournamentId) =>
  read(K.registrations, []).filter(
    (r) => !tournamentId || r.tournamentId === tournamentId,
  );

export const getRegistration = (tournamentId, userId) =>
  read(K.registrations, []).find(
    (r) => r.tournamentId === tournamentId && r.userId === userId,
  ) ?? null;

export function registerForTournament(
  tournamentId,
  userId,
  note = "",
  status = "pending",
) {
  if (getRegistration(tournamentId, userId))
    return getRegistration(tournamentId, userId);
  const reg = {
    id: uid("r"),
    tournamentId,
    userId,
    status, // pending | approved | declined
    seed: null,
    note: note.trim(),
    registeredAt: new Date().toISOString(),
  };
  write(K.registrations, [...read(K.registrations, []), reg]);
  return reg;
}

export function updateRegistration(id, patch) {
  write(
    K.registrations,
    read(K.registrations, []).map((r) =>
      r.id === id ? { ...r, ...patch } : r,
    ),
  );
}

export function withdrawRegistration(id) {
  write(
    K.registrations,
    read(K.registrations, []).filter((r) => r.id !== id),
  );
}

// ---------- demo data ----------

export const DEMO_PASSWORD = "spike123";

// Fake numbers. Replace a few with real WhatsApp numbers to test the wa.me buttons.
const SEED_PLAYERS = [
  {
    name: "Tanvir Ahmed",
    nick: "Tan",
    jersey: "7",
    phone: "+8801711000001",
    primary: "outside",
    secondary: ["opposite"],
    exp: "regional",
    notes: "BRAC Inter-University 2025 runner-up",
  },
  {
    name: "Nusrat Jahan",
    nick: "Nus",
    jersey: "3",
    phone: "+8801711000002",
    primary: "setter",
    secondary: ["ds"],
    exp: "club",
    notes: "Dhaka Women's League",
  },
  {
    name: "Rafi Hasan",
    nick: "Rafi",
    jersey: "12",
    phone: "+8801711000003",
    primary: "middle",
    secondary: ["opposite"],
    exp: "semipro",
    notes: "Dhaka Premier League 2024",
  },
  {
    name: "Samira Khan",
    nick: "Sam",
    jersey: "9",
    phone: "+8801711000004",
    primary: "libero",
    secondary: ["ds"],
    exp: "club",
    notes: "",
  },
  {
    name: "Imran Hossain",
    nick: "Immu",
    jersey: "21",
    phone: "+8801711000005",
    primary: "opposite",
    secondary: ["outside"],
    exp: "regional",
    notes: "Chattogram regional qualifiers",
  },
  {
    name: "Farhana Islam",
    nick: "Fari",
    jersey: "5",
    phone: "+8801711000006",
    primary: "ds",
    secondary: ["libero"],
    exp: "beginner",
    notes: "Campus pickup games",
  },
];

export async function seedDemoData() {
  const salt = "seedsalt";
  const hash = await hashPassword(DEMO_PASSWORD, salt);
  const mk = (id, phone, displayName, roles) => ({
    id,
    phone,
    displayName,
    roles,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  });
  const mkProfile = (userId, p) => ({
    userId,
    fullName: p.name,
    nickname: p.nick,
    jerseyNumber: p.jersey,
    whatsapp: { countryCode: "880", national: p.phone.slice(4), e164: p.phone },
    primaryPosition: p.primary,
    secondaryPositions: p.secondary,
    experienceLevel: p.exp,
    experienceNotes: p.notes,
    updatedAt: new Date().toISOString(),
  });

  const host = {
    name: "Demo Host",
    nick: "Coach",
    jersey: "1",
    phone: "+8801700000000",
    primary: "setter",
    secondary: ["ds"],
    exp: "club",
    notes: "Hosts the weekend tournaments",
  };
  const users = [mk("u_host", host.phone, host.name, ["host", "player"])];
  const profiles = [mkProfile("u_host", host)];
  SEED_PLAYERS.forEach((p, i) => {
    users.push(mk(`u_p${i + 1}`, p.phone, p.name, ["player"]));
    profiles.push(mkProfile(`u_p${i + 1}`, p));
  });

  const inTwoWeeks = new Date(Date.now() + 14 * 864e5)
    .toISOString()
    .slice(0, 10);
  const inThreeWeeks = new Date(Date.now() + 21 * 864e5)
    .toISOString()
    .slice(0, 10);

  const tournaments = [
    {
      id: "t_open",
      hostId: "u_host",
      name: "Dhaka Spike Open",
      date: inTwoWeeks,
      format: "Round Robin",
      teamSize: "6v6",
      entryFee: "৳500 per player",
      notes: "Bring a white and a dark shirt. Games start at 9am.",
      rules: { bestOf: 3 },
      status: "open",
      createdAt: new Date().toISOString(),
      matches: [
        {
          id: "m_demo",
          round: "Match 1",
          status: "scheduled",
          result: null,
          teams: [
            {
              name: "Team Coral",
              playerIds: ["u_p1", "u_p2", "u_p3"],
              guests: ["Guest 1", "Guest 2", "Guest 3"],
            },
            {
              name: "Team Navy",
              playerIds: ["u_p4", "u_p5"],
              guests: ["Guest 4", "Guest 5", "Guest 6", "Guest 7"],
            },
          ],
        },
      ],
    },
    {
      id: "t_ko",
      hostId: "u_host",
      name: "Friday Night Knockout",
      date: inThreeWeeks,
      format: "Knockout",
      teamSize: "4v4",
      entryFee: "Free",
      notes: "Casual 4v4 on the sand court.",
      rules: { bestOf: 1 },
      status: "open",
      createdAt: new Date().toISOString(),
      matches: [],
    },
  ];

  const stamp = new Date().toISOString();
  const registrations = SEED_PLAYERS.map((_, i) => ({
    id: `r_p${i + 1}`,
    tournamentId: "t_open",
    userId: `u_p${i + 1}`,
    status: i < 5 ? "approved" : "pending",
    seed: i < 5 ? i + 1 : null,
    note: i === 5 ? "First tournament, excited!" : "",
    registeredAt: stamp,
  }));

  write(K.users, users);
  write(K.profiles, profiles);
  write(K.tournaments, tournaments);
  write(K.registrations, registrations);
}

// Seeds only on the very first visit (when there are no users at all).
export async function ensureSeeded() {
  if (listUsers().length === 0) {
    await (isDemoNamespace() ? seedDemoCup() : seedDemoData());
  }
}

export async function resetDemoData() {
  Object.values(K).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  });
  await (isDemoNamespace() ? seedDemoCup() : seedDemoData());
}

// ---------- Demo Mode data: 4 teams x 7 players ----------

const DEMO_TEAMS = [
  {
    name: "Thunder Hawks",
    players: [
      "Tanvir Ahmed",
      "Nusrat Jahan",
      "Rafi Hasan",
      "Samira Khan",
      "Imran Hossain",
      "Farhana Islam",
      "Arif Chowdhury",
    ],
  },
  {
    name: "Coral Crushers",
    players: [
      "Mehedi Hasan",
      "Tasnim Akter",
      "Sabbir Rahman",
      "Nabila Sultana",
      "Rakib Uddin",
      "Sumaiya Khatun",
      "Jahid Karim",
    ],
  },
  {
    name: "Navy Ninjas",
    players: [
      "Shakib Anwar",
      "Anika Tabassum",
      "Fahim Reza",
      "Lamia Haque",
      "Tahmid Sarker",
      "Maliha Noor",
      "Rony Das",
    ],
  },
  {
    name: "Golden Spikers",
    players: [
      "Ayaan Mirza",
      "Priya Sen",
      "Zubair Alam",
      "Ishrat Jahan",
      "Nafis Kabir",
      "Rumana Akter",
      "Sohan Biswas",
    ],
  },
];
// Per team (7 players): captain first, then one libero, and a spread of experience levels.
const DEMO_ROLES = [
  "outside",
  "setter",
  "middle",
  "libero",
  "opposite",
  "outside",
  "middle",
];
const DEMO_JERSEYS = ["7", "2", "5", "1", "9", "11", "12"];
const DEMO_LEVELS = [
  "regional",
  "club",
  "semipro",
  "club",
  "regional",
  "beginner",
  "club",
];

export async function seedDemoCup() {
  const salt = "seedsalt";
  const hash = await hashPassword(DEMO_PASSWORD, salt);
  const stamp = new Date().toISOString();
  const mkUser = (id, phone, displayName, roles) => ({
    id,
    phone,
    displayName,
    roles,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: stamp,
  });
  const mkProfile = (
    userId,
    name,
    nick,
    jersey,
    phone,
    primary,
    secondary,
    exp,
    notes,
  ) => ({
    userId,
    fullName: name,
    nickname: nick,
    jerseyNumber: jersey,
    whatsapp: { countryCode: "880", national: phone.slice(4), e164: phone },
    primaryPosition: primary,
    secondaryPositions: secondary,
    experienceLevel: exp,
    experienceNotes: notes,
    updatedAt: stamp,
  });

  const users = [
    mkUser("u_host", "+8801700000000", "Demo Host", ["host", "player"]),
  ];
  const profiles = [
    mkProfile(
      "u_host",
      "Demo Host",
      "Coach",
      "1",
      "+8801700000000",
      "setter",
      ["ds"],
      "club",
      "Hosts the demo tournament",
    ),
  ];
  const registrations = [];
  const teams = [];

  let n = 0;
  DEMO_TEAMS.forEach((team, ti) => {
    const ids = [];
    team.players.forEach((name, pi) => {
      n += 1;
      const id = `u_p${n}`;
      const phone = `+88017110${String(n).padStart(5, "0")}`; // +8801711000001 ... 028
      ids.push(id);
      users.push(mkUser(id, phone, name, ["player"]));
      profiles.push(
        mkProfile(
          id,
          name,
          name.split(" ")[0].slice(0, 12),
          DEMO_JERSEYS[pi],
          phone,
          DEMO_ROLES[pi],
          pi === 3 ? ["ds"] : [],
          DEMO_LEVELS[(pi + ti) % DEMO_LEVELS.length],
          "",
        ),
      );
      registrations.push({
        id: `r_p${n}`,
        tournamentId: "t_demo",
        userId: id,
        status: "approved",
        seed: null,
        note: "",
        registeredAt: stamp,
      });
    });
    teams.push({
      id: `team${ti + 1}`,
      name: team.name,
      captainId: ids[0],
      playerIds: ids,
    });
  });

  // Round robin: every team plays every other team once (6 matches).
  const pairs = [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
    [1, 2],
  ];
  const matches = pairs.map(([a, b], i) => ({
    id: `m_demo${i + 1}`,
    round: `Round ${Math.floor(i / 2) + 1} · Match ${i + 1}`,
    status: "scheduled",
    result: null,
    teams: [a, b].map((t) => ({
      name: teams[t].name,
      playerIds: [...teams[t].playerIds],
      guests: [],
    })),
  }));

  const inTwoWeeks = new Date(Date.now() + 14 * 864e5)
    .toISOString()
    .slice(0, 10);
  const tournaments = [
    {
      id: "t_demo",
      hostId: "u_host",
      name: "Demo Cup",
      date: inTwoWeeks,
      format: "Round Robin",
      teamSize: "6v6",
      entryFee: "Free",
      notes:
        "Demo tournament: 4 teams of 7 players. Launch a match in the real engine, or use the simulator.",
      rules: { bestOf: 3 },
      status: "closed",
      createdAt: stamp,
      teams,
      draft: { status: "done", snake: true, order: [], picks: [] },
      matches,
    },
  ];

  write(K.users, users);
  write(K.profiles, profiles);
  write(K.tournaments, tournaments);
  write(K.registrations, registrations);
  write(K.session, { userId: "u_host", view: "host" }); // open Demo Mode already logged in
}
