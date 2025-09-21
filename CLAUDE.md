# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Space Inkvaders** is a trade-show arcade shooter built for Inkie's marketing events. It's a modernized Space Invaders game designed to capture visitor contact information while providing an engaging gaming experience.

**Purpose:**
- Trade show lead generation tool requiring name/email before gameplay
- Branded entertainment showcasing Inkie's technical capabilities
- Offline-first design with API sync for leaderboard competition
- Professional arcade cabinet experience on Raspberry Pi 5

**Target Deployment:**
- Raspberry Pi 5 in portrait-mounted coffee table cabinet
- Picade X HAT arcade controls (joystick + buttons)
- Chromium kiosk mode for reliable operation
- 8+ hour continuous runtime for trade show events

## Development Commands

**Development Server:**
- `npm run dev` - Portrait mode, keyboard controls (primary development)
- `npm run dev:mouse` - Portrait mode, mouse controls
- `npm run dev:landscape` - Landscape mode, keyboard controls
- `npm run dev:landscape:mouse` - Landscape mode, mouse controls

**Build:**
- `npm run build` - Production build (always run before deployment)
- `npm run build:portrait` - Portrait-specific build
- `npm run preview` - Preview production build

**Raspberry Pi Deployment:**
- `npm run deploy` - Deploy to production Pi with service restart
- `npm run deploy-dev` - Quick dev iteration (no service restart)
- `npm run pi:start` - Start Pi game server
- `npm run pi:stop` - Stop Pi game server
- `npm run pi:status` - Check Pi status and logs
- `npm run pi:restart` - Restart Pi game server
- `npm run pi:setup-autostart` - Configure Pi systemd auto-start

## Project Architecture

**Framework:** Phaser 3 TypeScript game built with Vite for Raspberry Pi 5 arcade cabinet

**Scene Flow:**
1. `BootScene` - Asset loading and initialization
2. `MenuScene` - Attract mode with animated title
3. `PlayerDataScene` - DOM overlay for name/email capture (blocking)
4. `GameScene` - Core gameplay with advanced weapon systems
5. `ResultsScene` - Game over screen with "Play Again" options
6. `LeaderboardScene` - Auto-switching Today/All-time scores

**Core Systems:**

1. **Orientation System** (`src/orientation.ts`)
   - Production: Portrait mode (720x1280) for vertical coffee table
   - Development: Landscape mode (1280x720) for horizontal monitors
   - Controlled via `VITE_ORIENTATION` environment variable
   - Game dimensions and UI positioning adapt automatically

2. **Weapon System** (`src/gameMechanics.ts`)
   - 3-slot system: Primary (modifications), Secondary (abilities), Shield (defense)
   - 14+ weapons across 4 rarity tiers (Green/Blue/Purple/Gold)
   - Drop delivery via Supply Planes (common) and Meteors (rare)
   - Weapon categories: Full Auto, Burst, Spread, Piercing, Homing, Lightning Chain, Nuke, Time Freeze, etc.

3. **Player Data System** (`src/scenes/PlayerData.ts`)
   - Required name/email capture before gameplay (DOM overlay)
   - Optional marketing consent (unchecked by default)
   - Session persistence with "Play Again" vs "New Player" options
   - Local storage with configurable API sync

4. **API Integration** (`src/api/LeaderboardAPI.ts`)
   - Configurable real/mock API via `VITE_USE_MOCK_API`
   - Score submission with player data, wave reached, game duration
   - Leaderboard retrieval with pagination and filtering
   - Graceful offline fallback to local scores

**Environment Variables:**
- `VITE_ORIENTATION` - "portrait" (production) or "landscape" (development)
- `VITE_MOUSE_CONTROLS` - "true"/"false" for mouse vs keyboard debugging
- `VITE_USE_MOCK_API` - "true"/"false" for API mocking during development
- `VITE_API_BASE` - Development API URL (http://localhost:3000)
- `VITE_API_BASE_PROD` - Production API URL (http://localhost:3000)

## Development Rules

**Deployment Policy** (from `.notes/development_rules.md`):
- **DO NOT deploy after every small change**
- Only deploy at major checkpoints (feature completion, bug fixes needing Pi testing, performance optimizations)
- Always run `npm run build` first to check for errors
- Test locally with `npm run dev` before deploying

**Testing Workflow:**
1. Local development: `npm run dev` (landscape, keyboard)
2. Portrait testing: `npm run dev:portrait` if needed
3. Build validation: `npm run build`
4. Pi deployment: `npm run deploy-dev` (quick iteration) or `npm run deploy` (full restart)

## Current Status

**Completed (Phases 1-4):**
- ✅ Complete playable Space Invaders with 14-weapon system
- ✅ Player data capture with DOM form validation
- ✅ Local storage with score persistence
- ✅ API integration with LeaderboardAPI and fallback
- ✅ Auto-switching Today/All-time leaderboard
- ✅ Pi deployment pipeline with one-command deployment
- ✅ 60fps performance confirmed on Pi 5

**In Progress (Phase 5):**
- 🎨 Visual polish - replace placeholder rectangles with Inkie-branded sprites
- 🔊 Audio system - SFX and background music
- 🎮 Bonus levels - Space-X Invaders, Competitor Carnage themes

## Hardware Configuration

**Target Setup:**
- Raspberry Pi 5 with display rotated to portrait via `/boot/config.txt`
- Picade X HAT for arcade controls (emits keyboard events)
- HDMI audio chain to Minirig speaker
- Chromium kiosk mode auto-start via systemd

**Controls:**
- Arrow keys or A/D: Move left/right
- Space: Primary fire (auto-fire with weapon modifications)
- X: Secondary fire (special abilities with charges)
- Z: Shield activation (defensive abilities)
- P/Esc: Pause
- Enter: Start/Confirm

## API Specification

See `LEADERBOARD_API_SPEC.md` for complete API documentation including:
- `POST /api/scores` - Score submission with player data
- `GET /api/scores/leaderboard` - Global leaderboard with pagination
- `GET /api/scores/player/{email}` - Player-specific statistics

## Development Notes

- Game designed for portrait mobile/arcade experience but supports landscape development
- All sprites currently use Phaser built-in graphics (rectangles) - ready for visual replacement
- Weapon system is fully implemented with duration timers and charge limits
- Player data modal is DOM-based (not canvas) for proper keyboard/accessibility support
- Pi deployment tested and working with external keyboard access - cabinet integration pending
- Performance optimized for 60fps with object pooling and efficient collision detection