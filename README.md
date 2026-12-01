# Space Inkvaders

A retro Space Invaders-inspired arcade shooter built with **Phaser 3**, **TypeScript**, and **Vite**.

## Features

- **Classic arcade gameplay** with progressive waves, destructible barriers, and UFO bonus ships
- **3-slot weapon drop system** (Primary, Secondary, and Shield) across 4 rarity tiers, delivered by supply planes and meteors
- **Theme system** with built-in **Classic** (programmatic pixel art) and **Brighton** visual themes
- **Portrait and landscape modes** (720x1280 portrait default, 1280x720 landscape option)
- **Offline-first leaderboard** using local storage, with optional HTTP backend support (see `LEADERBOARD_API_SPEC.md`)

## Getting Started

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5000`).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server in portrait mode (keyboard controls) |
| `npm run dev:mouse` | Start dev server in portrait mode with mouse controls |
| `npm run dev:landscape` | Start dev server in landscape mode |
| `npm run dev:brighton` | Start dev server using the Brighton theme |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

### Controls

- **Left / Right Arrow** or **A / D**: Move
- **Space**: Fire primary weapon
- **X**: Activate secondary weapon
- **Z**: Activate shield
- **P / Esc**: Pause

## Configuration

Copy `env.example` to `.env` to override defaults:

```bash
VITE_API_BASE=http://localhost:3000
VITE_ORIENTATION=portrait
VITE_MOUSE_CONTROLS=false
VITE_THEME=classic
```

## Audio Note

Sound effects are bundled in `public/assets/audio/`. Optional background wave music tracks (`wave_1.mp3`..`wave_5.mp3`) are not included in this repository; the game runs cleanly with sound effects when music files are absent.

## Licence

MIT License - see [LICENSE](./LICENSE).
