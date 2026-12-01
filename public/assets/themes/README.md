# Space Inkvaders Theme Assets

This directory contains themed sprite assets for different visual styles of the game.

## Theme Structure

Each theme has its own subdirectory:

```
themes/
└── brighton/           # Brighton landmarks & culture
```

## Usage

Set the theme via environment variable:

```bash
VITE_THEME=brighton npm run dev    # Brighton theme
VITE_THEME=classic npm run dev     # Default (programmatic pixel graphics)
```

## Asset Guidelines

- **PNG format** with alpha transparency for sprites
- **JPG format** for solid background layers
- **Consistent naming** following the pattern: `[category]_[name]_[state].png`

## Fallback Behavior

- Missing assets automatically fall back to placeholder graphics
- Game continues running even if entire theme directory is missing
- No performance impact from missing optional assets

## Current Status

- **Classic theme** - Built-in programmatic retro sprites
- **Brighton theme** - Included under `brighton/`
