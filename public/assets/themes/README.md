# Space Inkvaders Theme Assets

This directory contains themed sprite assets for different visual styles of the game.

## Theme Structure

Each theme has its own subdirectory:

```
themes/
├── brighton/           # Brighton landmarks & culture
├── spacex/            # Elon Musk, Tesla, SpaceX
├── competitors/       # Planoly, Hootsuite, Later logos
├── crypto/            # Bitcoin, Dogecoin themed
└── startup/           # Ping pong tables, kombucha bottles
```

## Usage

Set the theme via environment variable:

```bash
VITE_THEME=brighton npm run dev    # Brighton theme
VITE_THEME=spacex npm run dev      # Space-X theme
VITE_THEME=classic npm run dev     # Default (no theme assets)
```

## Asset Guidelines

- **PNG format** with alpha transparency for sprites
- **JPG format** for solid background layers
- **Exact dimensions** as specified in theme briefs
- **Consistent naming** following the pattern: `[category]_[name]_[state].png`

## Fallback Behavior

- Missing assets automatically fall back to placeholder graphics
- Game continues running even if entire theme directory is missing
- No performance impact from missing optional assets

## Theme Briefs

Detailed specifications for each theme are available in the project root:
- `Brighton_Sprite_Design_Brief.md` - Complete Brighton asset specifications
- Additional theme briefs will be created as needed

## Current Status

- ✅ **Theme system implemented** - Framework ready
- ✅ **Brighton brief complete** - 45 assets specified
- ⏳ **Asset creation** - Awaiting Brighton theme artwork
- ⏳ **Additional themes** - Space-X, Competitors, etc. (future phases)