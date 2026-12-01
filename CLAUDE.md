# CLAUDE.md

This file provides guidance for coding agents working in this repository.

## Project Overview

**Space Inkvaders** is a retro Space Invaders arcade shooter built with Phaser 3, TypeScript, and Vite. It features a multi-tier weapon drop system, Classic and Brighton visual themes, local score persistence, and an optional HTTP leaderboard API.

## Development Commands

**Development Server:**
- `npm run dev` - Portrait mode (720x1280), keyboard controls
- `npm run dev:mouse` - Portrait mode, mouse controls
- `npm run dev:landscape` - Landscape mode (1280x720), keyboard controls
- `npm run dev:landscape:mouse` - Landscape mode, mouse controls
- `npm run dev:brighton` - Portrait mode with Brighton theme

**Build:**
- `npm run build` - Production build
- `npm run build:portrait` - Portrait-specific build
- `npm run build:brighton` - Brighton theme portrait build
- `npm run preview` - Preview production build

## Project Architecture

**Framework:** Phaser 3 + TypeScript + Vite

**Scene Flow:**
1. `BootScene` - Asset loading, programmatic fallback sprites, animations
2. `MenuScene` - Title screen with score table and navigation
3. `PlayerDataScene` - DOM overlay for optional player name/email capture
4. `GameScene` - Core arcade gameplay, waves, cutscenes, and weapon systems
5. `ResultsScene` - Game over screen with score summary
6. `LeaderboardScene` - Today/All-time scores with local fallback

**Core Systems:**
1. **Orientation System** (`src/orientation.ts`) - Supports portrait (720x1280) and landscape (1280x720) via `VITE_ORIENTATION`.
2. **Weapon System** (`src/gameMechanics.ts`) - 3-slot system (Primary, Secondary, Shield) with 14+ weapons across 4 rarity tiers delivered by Supply Planes and Meteors.
3. **Theme System** (`src/themes/ThemeManager.ts`) - Supports `classic` (programmatic retro sprites) and `brighton` (custom artwork in `public/assets/themes/brighton/`), with automatic fallback to classic sprites.
4. **Audio System** (`src/audio/AudioManager.ts`) - Sound effects in `public/assets/audio/` with graceful handling when optional wave music tracks are absent.
5. **Leaderboard API** (`src/api/LeaderboardAPI.ts`) - Optional HTTP backend (`VITE_API_BASE`, default `http://localhost:3000`) with graceful offline fallback to local storage.

**Environment Variables:**
- `VITE_ORIENTATION` - `portrait` or `landscape`
- `VITE_MOUSE_CONTROLS` - `true`/`false`
- `VITE_THEME` - `classic` or `brighton`
- `VITE_USE_MOCK_API` - `true`/`false`
- `VITE_API_BASE` - Optional leaderboard API base URL (default `http://localhost:3000`)

## Controls

- Arrow keys or A/D: Move left/right
- Space: Primary fire
- X: Secondary weapon
- Z: Shield activation
- P / Esc: Pause
- Enter: Start / Confirm

## API Specification

See `LEADERBOARD_API_SPEC.md` for optional backend endpoint schemas (`POST /api/scores`, `GET /api/scores/leaderboard`, `GET /api/scores/player/{email}`).
