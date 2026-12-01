# RED STRING: Two Halves of a Map

> "Some strangers were always meant to meet."
> Two halves. One mystery. Zero chances alone.

A two-player cooperative mystery game built with React, TypeScript, Vite, Tailwind CSS, React Three Fiber, Framer Motion, GSAP, and Supabase.

## Setup & Deployment

### 1. Local Installation

```bash
npm install
cp .env.example .env
```

Fill in `.env` with your Supabase Project URL (e.g. `https://your-project.supabase.co` without `/rest/v1/`) and `VITE_SUPABASE_ANON_KEY`.

Start the development server:

```bash
npm run dev
```

### 2. Supabase Database & Auth Setup

1. Create a Supabase project and open **SQL Editor**.
2. Run the scripts in order:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/migrations/003_functions.sql`
   - `supabase/migrations/004_seed.sql`
   - `supabase/migrations/005_lobby_helpers.sql`
   - `supabase/migrations/006_matchmaking.sql`
3. Under **Authentication -> Providers**, enable **Email** (toggle off "Confirm email" for fast local demos) and optionally **Google**.
4. Under **Authentication -> URL Configuration**, add `http://localhost:5173/**` and your Vercel deployment URL `https://your-app.vercel.app/**` to **Redirect URLs**.

### 3. Vercel Deployment

This repository includes `vercel.json` with SPA fallback rewrites.
1. Import the project in Vercel.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
3. Add your Vercel URL to Supabase **Redirect URLs**.

## Map Solution Walkthroughs

### 1. The Lantern Village (Easy · 10 min)
- **Chapter 1**: `L1` = Stone Arch Bridge `(20,30)`, `L2` = Crimson Lantern Post `(40,30)`, `L3` = Mossy Wishing Well `(40,60)`, `L4` = Hilltop Fox Shrine `(60,20)`, `L5` = Riverside Teahouse `(20,70)`, `L6` = Old Watch Lantern `(60,60)`. Both press **Agree**.
- **False Clue**: Both `L2` and `L6` use the lantern icon; only B's relations distinguish them.
- **Chapter 2**: Start at `Stone Arch Bridge` `(20,30)`, follow `SUN (N), STAR (E), STAR (E), MOON (S)` -> `L2` (**Crimson Lantern Post**).
- **Chapter 3**: Both place pins at `(50, 45)` (midpoint between `L2` and `L6`, matching B's path intersection at `Y = 45`).

### 2. The Drowned Temple (Medium · 8 min)
- **Chapter 1**: `T1` = Sunken Gate `(20,25)`, `T2` = Tidal Obelisk `(40,25)`, `T3` = Coral Altar `(40,55)`, `T4` = Whispering Pool `(60,45)`, `T5` = Broken Aqueduct `(80,25)`, `T6` = Flooded Vault `(80,65)`, `T7` = Barnacle Obelisk `(20,65)`.
- **False Clue**: `T2` and `T7` are twin obelisks; only B identifies Tidal Obelisk as the true seal.
- **Chapter 2**: Start at `Tidal Obelisk` `(40,25)`, follow `TRIDENT (E), TRIDENT (E), SHELL (S), SHELL (S)` -> `T4` (**Whispering Pool**).
- **Chapter 3**: Both place pins at `(50, 50)` (midpoint between `T3` and `T4`, matching Pilgrim's Causeway at `Y = 50`).

### 3. The Mountain Pass (Hard · 6 min)
- **Chapter 1**: `M1` = Avalanche Cairn `(15,75)`, `M2` = Frozen Watchtower `(35,75)`, `M3` = Windmill Ridge `(35,45)`, `M4` = Eagle's Eyrie `(65,25)`, `M5` = Rope Suspension Span `(65,55)`, `M6` = Hermit's Bell `(85,55)`, `M7` = Glacier Cavern `(65,85)`, `M8` = Shattered Cairn `(15,55)`.
- **False Clue**: `M1` and `M8` are twin cairns; `M4` vs `M5` creates a false midpoint `(50,35)` vs `(50,50)`.
- **Chapter 2**: Start at `Avalanche Cairn` `(15,75)`, follow `GALE (E), GALE (E), SUMMIT (N), SUMMIT (N), SUMMIT (N)` -> `M3` (**Windmill Ridge**).
- **Chapter 3**: Both place pins at `(50, 50)` (midpoint between `M3` and `M5`, matching Timberline Trail at `Y = 50`).

## 2-Minute Judge Demo Script

1. **0:00–0:20**: Open Landing (`/`) — hover/scroll over the 3D split parchment map to show both halves joining along the glowing red thread.
2. **0:20–0:45**: Sign in as Player A in Browser 1 -> Create Room (`The Lantern Village`, Timed) -> Copy Invite Link -> Open Browser 2 (Incognito), sign in as Player B, and join. Point out the 3D lobby halves sliding together and Live Presence.
3. **0:45–1:25**: Start Expedition. Show side-by-side asymmetric views: Player A has unnamed icons/coordinates, Player B has names/relations/hidden paths. Spend 1 Whisper Token, solve Chapter 1 with dual **Agree**, trigger or solve Chapter 2, and converge pins at `(50, 45)` in Chapter 3.
4. **1:25–2:00**: Both players make their private Decision -> watch the GSAP **Signature Red String Reveal**, read the Plot Twist riddle, submit Memory Card reflections, and download the PNG Adventure Certificate.

## Security Test Checklist (RLS & Server Authority)

- [x] **Unauthenticated Route Guard**: Navigating to `/dashboard`, `/profile`, `/lobby/ABCD`, or `/game/ABCD` while signed out redirects to `/login`.
- [x] **Server-Only Puzzles Table**: `puzzles` has RLS enabled with zero policies and `REVOKE ALL` from `anon, authenticated`.
- [x] **Cross-Room Isolation**: `rooms`, `room_players`, `messages`, and `results` are gated by `is_room_member(room_id)`.
- [x] **Private Pin Isolation**: `room_pins` restricts `SELECT` to `user_id = auth.uid()`.
- [x] **Protected Profile Stats**: `protect_profile_stats` trigger blocks client-side updates to `games_played`, `games_won`, `unlocked_endings`, and `achievements`.
- [x] **Direct Clue Spoofing Blocked**: `messages` insert RLS restricts client inserts to `chat`, `reaction`, and `notebook`; `clue` messages require `share_clue` RPC.
