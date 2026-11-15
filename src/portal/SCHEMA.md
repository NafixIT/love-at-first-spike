# Data schema (portal module)

The app currently stores these tables in `localStorage` through `src/portal/lib/db.js`.
That file is the ONLY place that touches storage, so moving to Firebase or Supabase means
rewriting the function bodies in `db.js` (keep the function names) and making them `async`.

| Table | localStorage key | Primary key |
|---|---|---|
| Users | `lafs.users` | `id` |
| PlayerProfiles | `lafs.playerProfiles` | `userId` (1 profile per user) |
| Tournaments | `lafs.tournaments` | `id` (matches are nested inside) |
| Registrations | `lafs.registrations` | `id` (unique on `tournamentId` + `userId`) |
| Session | `lafs.session` | one object: `{ userId, view }` |

## Users
```json
{
  "id": "u_ab12cd",
  "phone": "+8801711000001",
  "displayName": "Tanvir Ahmed",
  "roles": ["player"],            // "player" | "host" | ["host","player"] = hybrid
  "passwordSalt": "…",
  "passwordHash": "…",            // MOCK ONLY: real apps must hash on a server (use Firebase/Supabase Auth)
  "createdAt": "2026-11-15T10:00:00.000Z"
}
```

## PlayerProfiles
```json
{
  "userId": "u_ab12cd",
  "fullName": "Tanvir Ahmed",
  "nickname": "Tan",                          // optional, "" if empty
  "jerseyNumber": "7",                        // optional, 1-3 digits as text
  "whatsapp": { "countryCode": "880", "national": "1711000001", "e164": "+8801711000001" },
  "primaryPosition": "outside",               // setter | outside | opposite | middle | libero | ds
  "secondaryPositions": ["opposite"],         // same ids, never contains the primary
  "experienceLevel": "regional",              // beginner | club | regional | semipro
  "experienceNotes": "BRAC Inter-University 2025 runner-up",
  "updatedAt": "2026-11-15T10:00:00.000Z"
}
```
WhatsApp link: `https://wa.me/<digits of e164>` (see `waLink` in `lib/phone.js`).

## Tournaments
```json
{
  "id": "t_open",
  "hostId": "u_host",
  "name": "Dhaka Spike Open",
  "date": "2026-11-29",                       // YYYY-MM-DD
  "format": "Round Robin",                    // Round Robin | Knockout | Pool Play
  "teamSize": "6v6",                          // 6v6 | 4v4 (engine supports 6v6 only for now)
  "entryFee": "৳500 per player",
  "notes": "Bring a white and a dark shirt.",
  "rules": { "bestOf": 3 },                   // passed to the match engine
  "status": "open",                           // open | closed (registration)
  "createdAt": "…",
  "matches": [
    {
      "id": "m_demo",
      "round": "Match 1",
      "status": "scheduled",                  // scheduled | completed
      "teams": [
        { "name": "Team Coral", "playerIds": ["u_p1", "u_p2"], "guests": ["Guest 1"] },
        { "name": "Team Navy",  "playerIds": ["u_p4"],         "guests": ["Guest 4"] }
      ],
      "result": null                          // or { "winner": 0, "sets": [2,0], "setScores": [[25,20],[25,18]] }
    }
  ]
}
```

## Registrations
```json
{
  "id": "r_p1",
  "tournamentId": "t_open",
  "userId": "u_p1",
  "status": "approved",                       // pending | approved | declined
  "seed": 1,                                  // number or null
  "note": "I can only play in the morning",
  "registeredAt": "…"
}
```
Player details are read live from PlayerProfiles, so editing a profile updates every pool.

## Suggested SQL (Supabase / Postgres)
```sql
create table users (
  id uuid primary key default gen_random_uuid(),   -- or reference auth.users(id)
  phone text unique not null,
  display_name text not null,
  roles text[] not null check (roles <@ array['player','host']),
  created_at timestamptz default now()
);

create table player_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  full_name text not null,
  nickname text,
  jersey_number text,
  whatsapp_e164 text not null,
  primary_position text not null,
  secondary_positions text[] default '{}',
  experience_level text not null,
  experience_notes text
);

create table tournaments (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references users(id),
  name text not null,
  date date not null,
  format text not null,
  team_size text not null,
  entry_fee text,
  notes text,
  best_of int default 3,
  status text default 'open'
);

create table registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  status text default 'pending',
  seed int,
  note text,
  registered_at timestamptz default now(),
  unique (tournament_id, user_id)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments(id) on delete cascade,
  round text,
  status text default 'scheduled',
  teams jsonb not null,      -- [{ name, playerIds, guests }, { ... }]
  result jsonb               -- { winner, sets, setScores }
);
```
