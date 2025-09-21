# Brighton-Themed Space Inkvaders Sprite Design Brief

**Project:** Space Inkvaders - Brighton Edition
**Client:** Inkie
**Date:** September 2025
**Deliverable:** Complete sprite asset package for Brighton-themed game variant

## 1. Project Overview

Transform the retro Space Invaders game into a Brighton-themed experience featuring iconic local landmarks, wildlife, and culture. The game maintains classic arcade mechanics while celebrating Brighton's unique character through custom sprite artwork.

**Target Audience:** Brighton locals, tourists, retro gaming enthusiasts
**Art Style:** Pixel art with modern polish, high contrast colors, arcade aesthetic
**Technical Requirements:** 32x32px to 160x80px sprites, transparent backgrounds, animation frames where specified

## 2. Asset Categories & Specifications

### 2.1 Player Ship
**Concept:** Brighton blue police helicopter
**Specifications:**
- **Base size:** 96x72px
- **Style:** Side-view, recognizable as Sussex Police helicopter
- **Colors:** Brighton blue primary (#0055AA), white accents, police markings
- **Animation:** Rotor blur effect (3 frames)
- **Details:** Include "POLICE" text, registration markings, searchlight

### 2.2 Enemy Aliens (3 Types)

#### Type 1: Seagulls (Most Common)
**Concept:** Aggressive Brighton seagulls
**Specifications:**
- **Base size:** 48x48px
- **Animation frames needed:**
  1. **Wings up** - wings raised above body
  2. **Wings neutral** - wings at body level
  3. **Wings down** - wings below body level
- **Cycle:** 3 frames @ 4 FPS (smooth flapping)
- **Colors:** White/grey body, yellow beak, beady black eyes
- **Attitude:** Menacing expression, slightly cartoonish
- **Points value:** 10 points (bottom rows)
- **Details now possible:** Feather texture, beak detail, beady eyes, aggressive expression

#### Type 2: Tourists (Medium)
**Concept:** Stereotypical tourists with cameras/maps
**Specifications:**
- **Base size:** 52x48px (slightly wider for backpacks)
- **Animation frames needed:**
  1. **Standing straight** - looking at map/camera
  2. **Slight lean left** - confused pose
  3. **Slight lean right** - turning head
- **Cycle:** 3 frames @ 2 FPS (slow, confused swaying)
- **Colors:** Bright clothing, oversized backpacks, sun hats
- **Details:** Cameras, maps, confused expressions, camera straps, clothing patterns
- **Points value:** 20 points (middle rows)

#### Type 3: Traffic Wardens (Rare)
**Concept:** Brighton's notorious parking enforcement
**Specifications:**
- **Base size:** 48x52px (taller for authority)
- **Animation frames needed:**
  1. **Left foot forward** - mid-stride, ticket machine ready
  2. **Both feet together** - standing, writing ticket
  3. **Right foot forward** - continuing patrol
- **Cycle:** 3 frames @ 3 FPS (determined march)
- **Colors:** High-vis yellow jackets, dark trousers
- **Details:** Ticket machines, stern expressions, clipboards, badge details, high-vis vest texture
- **Points value:** 30 points (top row)

### 2.3 UFOs
**Concept:** i360 observation pod
**Specifications:**
- **Base size:** 160x80px (larger, boss-like)
- **Colors:** White/silver metallic with blue accent lighting
- **Animation frames needed:**
  1. **Base rotation** - standard position
  2. **Rotate 120°** - showing different window angle
  3. **Rotate 240°** - completing rotation cycle
- **Cycle:** 3 frames @ 1 FPS (slow, majestic rotation)
- **Details:** Distinctive donut shape, observation windows, individual windows, support structure, LED lighting effects
- **Behavior:** Drops special "stick rock" weapons

### 2.4 Defensive Barriers (4 Unique Landmarks)

**Revised size:** 120x80px
**Damage states per barrier:** 4 frames total
1. **Intact** - full detail, pristine condition
2. **Light damage** - minor chips, scuffs
3. **Heavy damage** - significant structural damage
4. **Critical damage** - barely standing, major destruction

#### Brighton Palace Pier
- **Style:** Iconic Victorian pier structure
- **Colors:** White/cream buildings, blue sea beneath
- **Details:** Architectural features, weathering, realistic damage patterns

#### Royal Pavilion
- **Style:** Distinctive Indo-Islamic architecture
- **Colors:** Cream stone, ornate domes and minarets
- **Details:** Ornate details damaged progressively

#### Amex Stadium
- **Style:** Modern curved architecture
- **Colors:** White exterior, blue/white Albion colors
- **Details:** Panels fall away revealing structure

#### West Pier Ruins
- **Style:** Skeletal remains of burned pier
- **Colors:** Rust browns, weathered metal
- **Details:** Already damaged, crumbles dramatically

### 2.5 Weapon Pickups (Brighton Treats)

**Base size:** 32x32px (keeping original - these work well smaller)

#### Common Weapons (Green Crates)
**Concept:** Fish & chips boxes
- **Colors:** White boxes with traditional fish & chip shop branding
- **Animation:** Static (no animation needed)

#### Uncommon Weapons (Blue Crates)
**Concept:** Brighton rock sticks
- **Colors:** Pink rock with "BRIGHTON" text through center
- **Wrapping:** Traditional cellophane wrapper
- **Animation:** Static (no animation needed)

#### Rare Weapons (Purple Crates)
**Concept:** Craft beer bottles
- **Colors:** Dark bottles with Brighton brewery labels
- **Details:** Distinctive local brewery branding
- **Animation:** Static (no animation needed)

#### Legendary Weapons (Gold Crates)
**Concept:** Championship trophy (Brighton & Hove Albion FA Cup)
- **Colors:** Gold metallic, blue/white ribbons
- **Animation:** 3 frames with golden glow pulse
- **Details:** FA Cup trophy design with Brighton ribbons

### 2.6 Background Environments

#### Primary Background: Brighton Seafront
**Concept:** Panoramic Brighton beach scene
**Specifications:**
- **Dimensions:** 1920x1080px (scalable)
- **Elements:** Pebble beach, seafront buildings, distant hills
- **Lighting:** Golden hour or bright summer day
- **Style:** Photorealistic base with subtle pixel art filter
- **Parallax layers:** Sky, sea, buildings, beach (4 separate layers)

#### Alternative Backgrounds (Optional)
1. **The Lanes:** Narrow historic streets with quirky shops
2. **Brighton Marina:** Modern marina with yachts and apartments
3. **Devil's Dyke:** Rolling South Downs countryside view

### 2.7 Particle Effects & Explosions

#### Seagull Feathers
- Small white/grey feather particles on destruction
- Gentle floating animation

#### Fish & Chips Explosion
- Chips and batter pieces scatter on food crate destruction
- Golden/brown color palette

#### Police Helicopter Crash
- Blue/white debris, rotor pieces, dramatic smoke
- Emergency service color scheme

## 3. Detailed Animation Frame Requirements

### Seagull Wing Flapping Mechanics
```
Frame 1: Wings Up Position
- Wings angled 45° above horizontal
- Primary feathers spread and visible
- Body slightly compressed (preparing for downstroke)

Frame 2: Wings Neutral
- Wings level with body
- Transition frame, minimal wing detail
- Body at normal height

Frame 3: Wings Down Position
- Wings angled 45° below horizontal
- Wing tips nearly touching below body
- Body slightly extended (power stroke)
```
**Timing:** 150ms per frame (4 FPS), continuous loop

### Tourist Confusion Animation
```
Frame 1: Map Reading
- Head down, looking at map in hands
- Camera hanging from neck
- Backpack straps visible

Frame 2: Looking Around Left
- Head turned left, map lowered
- Slight lean left, confused expression
- One hand shading eyes

Frame 3: Looking Around Right
- Head turned right, map at side
- Slight lean right, concerned expression
- Free hand gesturing uncertainty
```
**Timing:** 500ms per frame (2 FPS), continuous loop

### Traffic Warden Patrol March
```
Frame 1: Left Foot Forward
- Left leg extended, right leg back
- Ticket machine held ready in right hand
- Determined facial expression, eyes scanning

Frame 2: Attention Position
- Feet together, upright stance
- Writing on ticket machine with stylus
- Head down, focused on task

Frame 3: Right Foot Forward
- Right leg extended, left leg back
- Ticket machine held in left hand
- Head up, scanning for violations
```
**Timing:** 333ms per frame (3 FPS), continuous loop

### i360 Pod Rotation
```
Frame 1: Front View (0°)
- Main windows facing forward
- Support cables visible on sides
- LED strip at base glowing blue

Frame 2: Angle View (120°)
- Windows at 2/3 angle
- Curved surface showing depth
- LED strip color shift to cyan

Frame 3: Profile View (240°)
- Side windows visible
- Full curved profile shown
- LED strip back to blue
```
**Timing:** 1000ms per frame (1 FPS), continuous loop

## 4. Destruction Sequences

Each enemy type needs a 4-frame destruction animation:

### Seagull Death:
1. Normal sprite with impact flash
2. Feathers start dispersing
3. More feathers, body fading
4. Feather cloud only

### Tourist Panic:
1. Normal sprite with surprise
2. Dropping map/camera
3. Arms flailing, stumbling
4. Puff of smoke/confusion

### Traffic Warden Defeat:
1. Normal sprite with shock
2. Ticket machine flying away
3. High-vis vest billowing
4. Whistle and badge falling

## 5. Additional Animation Considerations

### Idle Animations (Background Elements)
- **Sea waves:** Gentle 4-frame cycle for background ocean
- **Pier flags:** 3-frame flutter in sea breeze
- **i360 cable sway:** Subtle 2-frame movement
- **Background seagulls:** Distant flying cycles

## 6. Technical Specifications

### File Formats
- **Sprites:** PNG with alpha transparency
- **Backgrounds:** JPG (backgrounds) + PNG (overlay elements)
- **Animations:** Individual frames + sprite sheets

### Naming Convention
```
brighton_[category]_[name]_[frame].png

Examples:
brighton_alien_seagull_01.png
brighton_alien_seagull_02.png
brighton_alien_seagull_03.png
brighton_barrier_pier_intact.png
brighton_barrier_pier_light_damage.png
brighton_barrier_pier_heavy_damage.png
brighton_barrier_pier_critical_damage.png
brighton_weapon_fishnchips_common.png
brighton_bg_seafront_layer1.jpg
```

### File Delivery Format

For each animated sprite, deliver as:
1. **Individual PNG files:** `brighton_alien_seagull_frame01.png`
2. **Sprite sheet:** `brighton_alien_seagull_sheet.png` (all frames in one file)
3. **Animation timing file:** `brighton_animations.json` with frame durations

```json
{
  "seagull_flap": {
    "frames": 3,
    "duration_ms": 150,
    "loop": true
  },
  "tourist_confusion": {
    "frames": 3,
    "duration_ms": 500,
    "loop": true
  },
  "warden_patrol": {
    "frames": 3,
    "duration_ms": 333,
    "loop": true
  },
  "i360_rotation": {
    "frames": 3,
    "duration_ms": 1000,
    "loop": true
  }
}
```

### Color Palette Guidelines
- **Brighton Blue:** #0055AA (police, Albion colors)
- **Sea Blue:** #2E86AB
- **Pier White:** #F8F8FF
- **Pavilion Cream:** #F5F5DC
- **Seagull Grey:** #A8A8A8
- **High-Vis Yellow:** #FFFF00
- **Brighton Rock Pink:** #FFB6C1

## 7. Animation Requirements

### Frame Rates
- **Seagull flapping:** 4 FPS (smooth wing movement)
- **Tourist confusion:** 2 FPS (slow, confused swaying)
- **Traffic warden patrol:** 3 FPS (determined march)
- **Player helicopter rotor:** 8 FPS (rotor blur)
- **UFO i360 rotation:** 1 FPS (gentle rotation)
- **Particle effects:** 12 FPS (smooth)

### Animation Cycles
- All animations should loop seamlessly
- Idle animations for non-moving elements
- Destruction sequences (4 frames showing progressive destruction)

## 8. Deliverables Checklist

### Essential Assets (Phase 1)
- [ ] Player helicopter (base + rotor animation)
- [ ] 3 alien types (3 frames each + 4 destruction frames each)
- [ ] i360 UFO (3 rotation frames)
- [ ] 4 landmark barriers (4 damage states each = 16 total images)
- [ ] 4 weapon pickup types
- [ ] Primary seafront background (4 parallax layers)

### Enhanced Assets (Phase 2)
- [ ] Destruction particle effects
- [ ] Alternative backgrounds
- [ ] Enhanced animation frames
- [ ] Sound effect visual cues
- [ ] Weather variants (sunny/cloudy)

### Quality Assurance
- [ ] All sprites scale cleanly at 2x, 3x, 4x sizes
- [ ] Consistent lighting direction across all assets
- [ ] Color palette adherence verified
- [ ] Animation frame timing tested in-game
- [ ] Cultural sensitivity review (respectful representation)

## 9. Reference Materials

### Photographic References Needed
- Brighton Palace Pier (multiple angles)
- Royal Pavilion (front view, architectural details)
- Amex Stadium (exterior, match day atmosphere)
- West Pier ruins (dramatic skeletal structure)
- i360 observation pod (close-up details)
- Sussex Police helicopter (official imagery)
- Brighton seagulls (aggressive poses)
- Brighton rock candy (traditional packaging)
- Local fish & chips presentation

### Style References
- Classic Space Invaders sprites (proportions, clarity)
- Modern pixel art games (Shovel Knight, Hyper Light Drifter)
- Brighton tourism photography (color palette, mood)
- Retro arcade cabinet art (high contrast, bold colors)

---

**Budget Estimate:** £3,500 - £5,500 for complete asset package
**Timeline:** 4-5 weeks for Phase 1 delivery
**Revision Rounds:** 2 included, additional at £150/day
**License:** Full commercial rights for Inkie's use

This brief provides the creative foundation for a uniquely Brighton gaming experience that celebrates local culture while maintaining the addictive gameplay of the classic arcade original.