# Starlight Charter — Voyage of the Kestrel

[![Make the best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hellboys87/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hellboys87/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

You are Captain of the survey ship **Kestrel**, chartered by the Meridian Survey Guild to map twelve worlds, stations and anomalies across a star system — and bank 3,000 CR before the 8-minute mission clock runs out. Thrust costs fuel, so every route is a decision: burn straight for the rich far worlds, or hop between cheap near ones? **Scan** a world to learn its true value and its secret; **dock** to harvest it. Three discoveries change everything: the **Ion Scoop** (+50% harvests), the **Ancient Beacon** (unlocks the far ring beyond the veil) and **First Light** at The Shimmer, the charter's prize. Refuel only at stations — and beware the Sable Maw, which drinks fuel from ships that drift too close.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome, for example:

```sh
cd game && python3 -m http.server 8080
```

then open http://localhost:8080. No build step, no network requests, no external assets — everything is drawn and sounded in code.

## How to play

- **Fly:** WASD / arrow keys (thrust, with real drift) or click a world to set the autopilot
- **Scan:** E (or the SCAN button) — reveals a site's true value and hidden trait, costs 1 fuel
- **Dock / harvest:** F (or the DOCK button) when inside a world's ring
- **Brake:** Space · **Pause:** P · **Restart:** R · **Mute:** M
- Refuel at Meridian Anchorage, Drift Market or Farlight Beacon: 1 CR buys 2 fuel
- The charter is complete at 3,000 CR; the mission ends when the clock hits 00:00
