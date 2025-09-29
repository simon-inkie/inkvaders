# Audio System Specification

## Overview
Space Inkvaders audio system with minimal essential sounds and rotating wave soundtracks for dynamic gameplay experience.

## File Structure

```
public/assets/audio/
├── sfx/
│   ├── player_shoot.wav
│   ├── player_hit.wav
│   ├── alien_destroy.wav
│   ├── ufo_destroy.wav
│   ├── weapon_pickup.wav
│   ├── weapon_activate.wav
│   ├── wave_complete.wav
│   └── game_over.wav
└── music/
    ├── wave_1.wav
    ├── wave_2.wav
    ├── wave_3.wav
    ├── wave_4.wav
    └── wave_5.wav
```

## Sound Effects (8 Essential)

### Player Actions
- **`player_shoot.wav`** - Clean laser zap sound
  - Duration: 200-300ms
  - Triggered: Every bullet fired
  - Volume: Medium

- **`player_hit.wav`** - Player damage/explosion
  - Duration: 500ms
  - Triggered: Player loses life
  - Volume: High (important feedback)

### Enemy Actions
- **`alien_destroy.wav`** - Alien death pop/explosion
  - Duration: 300ms
  - Triggered: Any alien destroyed
  - Volume: Medium

- **`ufo_destroy.wav`** - UFO explosion (bigger)
  - Duration: 800ms
  - Triggered: UFO destroyed
  - Volume: High

### Weapon System
- **`weapon_pickup.wav`** - Satisfying collection sound
  - Duration: 400ms
  - Triggered: Weapon crate collected
  - Volume: Medium-High

- **`weapon_activate.wav`** - Power-up activation
  - Duration: 300ms
  - Triggered: Weapon equipped/activated
  - Volume: Medium

### Game Events
- **`wave_complete.wav`** - Success fanfare
  - Duration: 1-2 seconds
  - Triggered: All aliens destroyed
  - Volume: High

- **` .wav`** - Dramatic failure sound
  - Duration: 2-3 seconds
  - Triggered: Player runs out of lives
  - Volume: High

## Wave Music System

### Track Rotation
- **5 tracks rotating cyclically**
- Wave 1 → `wave_1.wav`
- Wave 2 → `wave_2.wav`
- Wave 3 → `wave_3.wav`
- Wave 4 → `wave_4.wav`
- Wave 5 → `wave_5.wav`
- Wave 6 → `wave_1.wav` (cycle repeats)

### Track Progression Style
1. **Wave 1**: Intro/buildup energy - atmospheric start
2. **Wave 2**: Higher intensity - action builds
3. **Wave 3**: Peak action/tension - full combat energy
4. **Wave 4**: Complex/layered - sophisticated arrangements
5. **Wave 5**: Epic/climactic - maximum intensity (repeats for wave 6+)

### Music Behavior
- **Crossfade**: Smooth 2-second transition between wave tracks
- **Cutscene**: Fade out during i360 cutscene, fade back in after
- **Menu/Results**: Silent or low ambient
- **Loop**: Each track seamlessly loops during wave
- **Length**: 30-60 seconds per track (avoids repetition fatigue)

## Technical Specifications

### Audio Format
- **Format**: `.wav` or `.mp3` (Phaser 3 compatible)
- **Quality**: 22kHz sample rate, mono acceptable for retro feel
- **Volume**: Consistent levels across all files
- **Compression**: Light compression to keep file sizes reasonable

### Implementation Requirements
- **Location**: All files in `public/assets/audio/` structure
- **Fallback**: Game must work silently if audio fails to load
- **Performance**: Preload all audio in Boot scene
- **Volume Control**: Separate SFX and music volume controls
- **Theme Support**: Audio system should support theme-specific variants later

## Integration Points

### Boot Scene
- Preload all SFX and music files
- Create audio sprite configurations
- Handle loading errors gracefully

### Game Scene
- Play appropriate wave music on wave start
- Trigger SFX on game events
- Handle crossfading between tracks
- Mute/fade during cutscenes

### Sound Manager Class
- Centralized audio control
- Volume management
- Crossfade utilities
- Theme-aware audio selection (future)

## Style Guidelines

### SFX Style
- **Retro/Arcade**: 8-bit or modern retro-styled sounds
- **Punchy**: Clear, immediate feedback
- **Non-jarring**: Suitable for extended play sessions

### Music Style
- **Genre**: Synthwave, chiptune, or electronic
- **Mood**: Energetic but not overwhelming
- **Tempo**: Medium to high energy (120-140 BPM suggested)
- **Theme**: Space/sci-fi appropriate

## Future Expansion

### Optional Later Additions
- Background ambient sounds
- Barrier damage/destruction sounds
- Special weapon-specific SFX (lightning, nuke, etc.)
- Theme-specific music variants (Brighton beach sounds, etc.)
- Dynamic music layers based on game intensity

### Brighton Theme Audio
- Could include seagull calls, waves, pier sounds
- Brighton-specific weapon SFX variants
- Local accent voice clips for power-ups

## File Naming Convention
- **SFX**: `action_target.wav` (e.g., `player_shoot.wav`)
- **Music**: `wave_X.wav` where X is wave number
- **Future themes**: `soundname_themename.wav` (e.g., `wave_1_brighton.wav`)