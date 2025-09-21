// Game Mechanics Configuration
// This file contains all the tunable parameters for gameplay balance and progression

export interface PowerSystemConfig {
  maxPower: number;
  startingPower: number;
  powerRegenRate: number; // Power per second
  firePowerCost: number;
  minFireDelay: number; // Milliseconds between shots
}

export interface AlienConfig {
  baseSpeed: number;
  speedIncreasePerWave: number;
  shootingChance: number; // Per frame chance (0.005 = ~0.5% per frame)
  shootingChanceIncreasePerWave: number;
  bulletSpeed: number;
  dropDistance: number; // Pixels to drop when hitting edge
}

export interface PlayerConfig {
  speed: number;
  bulletSpeed: number;
  startingLives: number;
  invincibilityTime: number; // Milliseconds of red flash
}

export interface UFOConfig {
  spawnDelay: number; // Milliseconds between UFO spawns
  speed: number;
  bombDropDelay: { min: number; max: number }; // Random delay range
  bombSpeed: number;
  bonusPoints: number;
}

export interface WaveConfig {
  baseInvaderCount: { rows: number; cols: number };
  invaderSpacing: number;
  startY: number;
  pointValues: {
    green: number;   // Top row
    blue: number;    // Middle rows  
    purple: number;  // Bottom rows
  };
}

export interface ProgressionConfig {
  // How difficulty scales with wave number
  maxWaveForScaling: number; // After this wave, difficulty stops increasing
  powerRegenScaling: number; // Multiplier per wave (0.95 = 5% slower each wave)
  alienSpeedScaling: number; // Multiplier per wave (1.1 = 10% faster each wave)
  alienShootingScaling: number; // Multiplier per wave (1.2 = 20% more shooting)
  ufoSpawnScaling: number; // Multiplier per wave (0.9 = 10% more frequent)
}

// Default game mechanics - easily tweakable!
export const GAME_MECHANICS = {
  power: {
    maxPower: 100,
    startingPower: 100,
    powerRegenRate: 25, // 25 power per second = 4 seconds to full recharge
    firePowerCost: 15,  // ~6-7 shots before empty
    minFireDelay: 0   // Max 5 shots per second
  } as PowerSystemConfig,

  aliens: {
    baseSpeed: 0.5,     // Base horizontal movement speed
    speedIncreasePerWave: 0.1, // +0.1 speed each wave
    shootingChance: 0.005, // 0.5% chance per frame (~1-2 shots per second total)
    shootingChanceIncreasePerWave: 0.001, // +0.1% per wave
    bulletSpeed: 180,   // 60% of player bullet speed
    dropDistance: 24    // Pixels to drop when hitting screen edge
  } as AlienConfig,

  player: {
    speed: 300,
    bulletSpeed: 300,
    startingLives: 3,
    invincibilityTime: 200 // 200ms red flash
  } as PlayerConfig,

  ufo: {
    spawnDelay: 15000,  // 15 seconds between UFOs
    speed: 80,
    bombDropDelay: { min: 2000, max: 5000 }, // 2-5 seconds after spawn
    bombSpeed: 150,
    bonusPoints: 500
  } as UFOConfig,

  wave: {
    baseInvaderCount: { rows: 5, cols: 10 }, // Landscape default
    invaderSpacing: 60,
    startY: 100,
    pointValues: {
      green: 30,   // Top row (hardest to reach)
      blue: 20,    // Middle rows
      purple: 10   // Bottom rows (easiest to reach)
    }
  } as WaveConfig,

  progression: {
    maxWaveForScaling: 10, // Difficulty caps at wave 10
    powerRegenScaling: 0.95,    // 5% slower power regen each wave
    alienSpeedScaling: 1.08,    // 8% faster aliens each wave  
    alienShootingScaling: 1.15, // 15% more alien shooting each wave
    ufoSpawnScaling: 0.92       // 8% more frequent UFOs each wave
  } as ProgressionConfig
};

// Helper functions to calculate wave-based difficulty
export class GameMechanics {
  static getPowerRegenRate(wave: number): number {
    const scaledWave = Math.min(wave, GAME_MECHANICS.progression.maxWaveForScaling);
    return GAME_MECHANICS.power.powerRegenRate * Math.pow(GAME_MECHANICS.progression.powerRegenScaling, scaledWave - 1);
  }

  static getAlienSpeed(wave: number): number {
    const scaledWave = Math.min(wave, GAME_MECHANICS.progression.maxWaveForScaling);
    return GAME_MECHANICS.aliens.baseSpeed * Math.pow(GAME_MECHANICS.progression.alienSpeedScaling, scaledWave - 1);
  }

  static getAlienShootingChance(wave: number): number {
    const scaledWave = Math.min(wave, GAME_MECHANICS.progression.maxWaveForScaling);
    return GAME_MECHANICS.aliens.shootingChance * Math.pow(GAME_MECHANICS.progression.alienShootingScaling, scaledWave - 1);
  }

  static getUFOSpawnDelay(wave: number): number {
    const scaledWave = Math.min(wave, GAME_MECHANICS.progression.maxWaveForScaling);
    return GAME_MECHANICS.ufo.spawnDelay * Math.pow(GAME_MECHANICS.progression.ufoSpawnScaling, scaledWave - 1);
  }

  // Debug info for current wave difficulty
  static getWaveDifficultyInfo(wave: number): string {
    return `Wave ${wave} Difficulty:
- Power Regen: ${this.getPowerRegenRate(wave).toFixed(1)}/sec
- Alien Speed: ${this.getAlienSpeed(wave).toFixed(2)}
- Alien Shooting: ${(this.getAlienShootingChance(wave) * 100).toFixed(2)}% per frame
- UFO Spawn: ${(this.getUFOSpawnDelay(wave) / 1000).toFixed(1)}sec`;
  }
}

// Weapon system configuration (for future weapon drops)
export interface WeaponConfig {
  name: string;
  firePowerCost: number;
  minFireDelay: number;
  bulletSpeed: number;
  bulletCount: number; // For spread shots
  duration: number;    // For temporary weapons (ms)
  special?: string;    // Special effects
}

// Weapon Drop System Configuration
export interface WeaponDropConfig {
  spawnChance: number; // Chance per wave completion
  ufoDropChance: number; // Chance when UFO destroyed
  expireTime: number; // Milliseconds before pickup expires
  flashWarningTime: number; // When to start flashing before expire
}

export interface DeliveryMethodConfig {
  planeSpeed: number;
  parachuteSpeed: number;
  meteorSpeed: number;
  meteorTrailLength: number;
}

// Add to GAME_MECHANICS
export const WEAPON_DROP_SYSTEM = {
  drops: {
    spawnChance: 0.8, // 80% chance per wave
    ufoDropChance: 0.6, // 60% chance from UFO
    expireTime: 30000, // 30 seconds (much longer)
    flashWarningTime: 5000 // Flash for last 5 seconds
  } as WeaponDropConfig,

  delivery: {
    planeSpeed: 120, // Pixels per second
    parachuteSpeed: 40, // Slow float down
    meteorSpeed: 300, // Fast dramatic entry
    meteorTrailLength: 80 // Pixel length of trail
  } as DeliveryMethodConfig,

  rarityChances: {
    common: 0.45,    // 45%
    uncommon: 0.35,  // 35%
    rare: 0.15,      // 15%
    legendary: 0.05  // 5%
  }
};

export const WEAPON_TYPES = {
  basic: {
    name: 'Basic Cannon',
    firePowerCost: 15,
    minFireDelay: 200,
    bulletSpeed: 300,
    bulletCount: 1,
    duration: 0 // Permanent
  } as WeaponConfig,

  rapidFire: {
    name: 'Rapid Fire',
    firePowerCost: 10,   // Cheaper shots
    minFireDelay: 100,   // Twice as fast
    bulletSpeed: 300,
    bulletCount: 1,
    duration: 10000,     // 10 seconds
    special: 'reduced_cost'
  } as WeaponConfig,

  spread: {
    name: 'Spread Shot',
    firePowerCost: 25,   // More expensive
    minFireDelay: 300,   // Slightly slower
    bulletSpeed: 280,
    bulletCount: 3,      // Triple shot
    duration: 8000,      // 8 seconds
    special: 'multi_bullet'
  } as WeaponConfig,

  powerBlast: {
    name: 'Power Blast',
    firePowerCost: 40,   // Very expensive
    minFireDelay: 500,   // Much slower
    bulletSpeed: 350,    // Faster bullets
    bulletCount: 1,
    duration: 6000,      // 6 seconds
    special: 'piercing'  // Goes through multiple aliens
  } as WeaponConfig
};
