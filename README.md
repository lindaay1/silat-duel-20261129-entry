# Silat Duel — make.fun entry

**Competition:** best-two-player-fighting-game-20261129-1200 — "Make the best two-player fighting game"
**Pot:** $100, top 50 (1st $20). **Entry fee:** $0. **Deadline:** 30 Nov 2026 19:00 WIB.

## The game

Two pesilat fight in a pendopo at sunset, over the rice terraces:
**Raka** (red, headband) vs **Sinta** (blue, sanggul). Two players, one
keyboard, one screen.

| | Raka (P1) | Sinta (P2) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (fast, close) | F | , |
| Kick (slower, longer) | G | . |
| Jurus kilat (full meter) | H | / |

Punches are quick and close (6 dmg), kicks reach further and hurt more
(10 dmg, more recovery), jurus kilat is a dashing strike (20 dmg) that
needs a full meter — meter builds when you land or take hits. Blocking
holds a blow for 1 chip damage. Hits freeze the action for a few frames
(hit-stop), shove the victim back, and throw sparks. Rounds last 60
seconds; first to take 2 rounds wins the match (best of 3). Sounds are
synthesized with WebAudio: thwacks, blocks, jumps, a kendang-style round
start, and a low gong for K.O.

## Files

- `game/index.html` + `game/src/*.js` — the whole game, plain static
  files, no library, no network request. Split by job: `config.js`
  (tuning + palette), `world.js` (rules + combat), `render.js` (drawing),
  `input.js` (two-player keyboard), `audio.js` (synthesized sounds),
  `shots.js` (deterministic screenshot scenes), `main.js` (loop + screens).
- `screenshots/` — 4 real renders of the game's own code in headless
  Chrome: title, mid-fight, jurus kilat, K.O.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and builds `dossier.json`.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `serve.ts` — serves `game/` on http://localhost:8080 for local play.

## Play it

```
node serve.ts
# open http://localhost:8080 — press Enter, then fight
```

## Screenshot scenes

`shots.json` maps each screenshot to a `?shot=` scene the game stages
by playing its own rules forward with an autopilot: `start` (title),
`fight` (a blow in flight), `special` (jurus kilat dash), `ko` (a real
K.O. ending a round).
