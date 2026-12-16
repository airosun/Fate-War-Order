# Fate War Order

Turn-based 4v4 servant battler — online PvP with a vs CPU mode. **First iteration: 60 servants (FGO No. 1–60).**

## Run it

```bash
npm install
npm start            # http://localhost:3000
```

- **Battle vs CPU** runs entirely in the browser (Easy / Normal / Hard).
- **Online PvP**: one player creates a room and shares the 5-letter code; the battle runs on the server.
- **Asset Gallery** (`/gallery.html`): every status/Path/class icon, placeholder token and animation, each with an ID to reference in change requests.

Deploys to Render as a Node web service (`npm install` / `npm start`; the server reads `PORT`).

## How a battle works

- Turn order by SPD (top bar). Action Advance / Delay move servants along it.
- Shared team **SP** (max 5, start 3): Basic +1, Skill usually −1 (some cost HP).
- **Energy** fills from acting and being hit; when full, the servant's **Noble Phantasm** is ready. NPs can be fired on your turn or in a **response window** right before an enemy acts.
- Each servant has one **Talent** with its own resource; many unlock an **Enhanced Basic**.
- Paths (Conquest, Calamity, Command, Curse, Aegis, Grace, Madness, Legend) each add a small bonus. No class advantage, no Break.
- Win by KO-ing all enemy servants, or by higher total HP% at the end of Cycle 10.

## Code map

| File | What it is |
| --- | --- |
| `public/js/engine.js` | Deterministic battle engine shared by browser and server (timeline, SP, energy, statuses, shields, summons, follow-ups, response window). Emits an event list for every command. |
| `public/js/kits.js` | All 60 kits as code: stats, Basic/Enhanced/Skill/NP, Talent hooks, animation styles. |
| `public/js/ai.js` | CPU opponent + random team picker. |
| `public/js/icons.js` | Original SVG icon set and placeholder servant tokens. |
| `public/js/fx.js` | Effect animations (slashes, projectiles, beams, fields, NP cut-in banner, floating text). |
| `public/js/app.js` | Menus, team builder, battle screen (event playback, targeting, log), online client. |
| `server.js` | Express + Socket.IO rooms; runs the engine for PvP; auto-passes idle response windows (20s) and idle turns (120s). |
| `tools/sim.js` | `npm run sim` — headless CPU-vs-CPU matches: crash/stall check + per-servant win rates. |
| `tools/build-gallery.js` | `npm run gallery` — rebuilds `public/gallery.html` and a single-file `dist/gallery.html`. |

## Art

All servant art is placeholder (monogram tokens). To add real art later, replace `ICONS.token()` in `public/js/icons.js` with an `<img>` per servant key.
