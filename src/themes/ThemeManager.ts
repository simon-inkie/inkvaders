// Theme system for managing different visual styles
// Supports multiple themes with fallback to placeholder graphics

import { CONFIG } from '../config';

export interface ThemeConfig {
  name: string;
  displayName: string;
  assetPath: string;
  description: string;
}

export interface AssetMapping {
  key: string;
  filename: string;
  size: { width: number; height: number };
  frames?: number; // For animated sprites
  required: boolean; // If false, will fallback to placeholder
}

export class ThemeManager {
  private currentTheme: ThemeConfig;
  private availableThemes: Map<string, ThemeConfig> = new Map();

  constructor() {
    // Register all available themes
    this.registerThemes();

    // Set theme from config
    const configTheme = CONFIG.THEME;
    this.currentTheme = this.availableThemes.get(configTheme) || this.getClassicTheme();

    console.log(`Theme system initialized: ${this.currentTheme.displayName}`);
  }

  private registerThemes() {
    // Classic theme (current placeholder graphics)
    this.availableThemes.set('classic', this.getClassicTheme());

    // Brighton theme
    this.availableThemes.set('brighton', {
      name: 'brighton',
      displayName: 'Brighton Edition',
      assetPath: 'assets/themes/brighton/',
      description: 'Brighton landmarks, seagulls, and local culture'
    });

    // Future themes from build plan
    this.availableThemes.set('spacex', {
      name: 'spacex',
      displayName: 'Space-X Invaders',
      assetPath: 'assets/themes/spacex/',
      description: 'Elon Musk, Tesla, and SpaceX themed'
    });

    this.availableThemes.set('competitors', {
      name: 'competitors',
      displayName: 'Competitor Carnage',
      assetPath: 'assets/themes/competitors/',
      description: 'Planoly, Hootsuite, Later logos as targets'
    });

    this.availableThemes.set('crypto', {
      name: 'crypto',
      displayName: 'Crypto Chaos',
      assetPath: 'assets/themes/crypto/',
      description: 'Bitcoin, Dogecoin themed invaders'
    });

    this.availableThemes.set('startup', {
      name: 'startup',
      displayName: 'Startup Zombies',
      assetPath: 'assets/themes/startup/',
      description: 'Ping pong tables, kombucha bottles, startup tropes'
    });
  }

  private getClassicTheme(): ThemeConfig {
    return {
      name: 'classic',
      displayName: 'Classic Space Invaders',
      assetPath: '', // Uses programmatic graphics
      description: 'Retro pixel art style with placeholder graphics'
    };
  }

  getCurrentTheme(): ThemeConfig {
    return this.currentTheme;
  }

  setTheme(themeName: string): boolean {
    const theme = this.availableThemes.get(themeName);
    if (theme) {
      this.currentTheme = theme;
      return true;
    }
    return false;
  }

  getAvailableThemes(): ThemeConfig[] {
    return Array.from(this.availableThemes.values());
  }

  // Generic asset mapping that works for all themes
  getAssetMappings(): AssetMapping[] {
    return [
      // Player ship
      { key: 'player', filename: 'player.png', size: { width: 96, height: 72 }, required: true },
      { key: 'player_rotor', filename: 'player_rotor.png', size: { width: 96, height: 72 }, frames: 3, required: false },

      // Enemy aliens - Type 1 (most common, bottom rows)
      { key: 'alien1_frame01', filename: 'alien1_frame01.png', size: { width: 48, height: 48 }, required: true },
      { key: 'alien1_frame02', filename: 'alien1_frame02.png', size: { width: 48, height: 48 }, required: true },
      { key: 'alien1_frame03', filename: 'alien1_frame03.png', size: { width: 48, height: 48 }, required: true },

      // Enemy aliens - Type 2 (medium, middle rows)
      { key: 'alien2_frame01', filename: 'alien2_frame01.png', size: { width: 52, height: 48 }, required: true },
      { key: 'alien2_frame02', filename: 'alien2_frame02.png', size: { width: 52, height: 48 }, required: true },
      { key: 'alien2_frame03', filename: 'alien2_frame03.png', size: { width: 52, height: 48 }, required: true },

      // Enemy aliens - Type 3 (rare, top row)
      { key: 'alien3_frame01', filename: 'alien3_frame01.png', size: { width: 48, height: 52 }, required: true },
      { key: 'alien3_frame02', filename: 'alien3_frame02.png', size: { width: 48, height: 52 }, required: true },
      { key: 'alien3_frame03', filename: 'alien3_frame03.png', size: { width: 48, height: 52 }, required: true },

      // UFO boss
      { key: 'ufo_1', filename: 'ufo_frame01.png', size: { width: 160, height: 80 }, required: true },
      { key: 'ufo_2', filename: 'ufo_frame02.png', size: { width: 160, height: 80 }, required: true },
      { key: 'ufo_3', filename: 'ufo_frame03.png', size: { width: 160, height: 80 }, required: true },

      // i360 Tower for cutscene
      { key: 'i360_spike', filename: 'i360_spike.png', size: { width: 40, height: 800 }, required: false },

      // Barriers - 4 unique landmarks with 4 damage states each
      { key: 'barrier1_intact', filename: 'barrier1_intact.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier1_light_damage', filename: 'barrier1_light_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier1_heavy_damage', filename: 'barrier1_heavy_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier1_critical_damage', filename: 'barrier1_critical_damage.png', size: { width: 120, height: 80 }, required: true },

      { key: 'barrier2_intact', filename: 'barrier2_intact.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier2_light_damage', filename: 'barrier2_light_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier2_heavy_damage', filename: 'barrier2_heavy_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier2_critical_damage', filename: 'barrier2_critical_damage.png', size: { width: 120, height: 80 }, required: true },

      { key: 'barrier3_intact', filename: 'barrier3_intact.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier3_light_damage', filename: 'barrier3_light_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier3_heavy_damage', filename: 'barrier3_heavy_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier3_critical_damage', filename: 'barrier3_critical_damage.png', size: { width: 120, height: 80 }, required: true },

      { key: 'barrier4_intact', filename: 'barrier4_intact.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier4_light', filename: 'barrier4_light_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier4_heavy', filename: 'barrier4_heavy_damage.png', size: { width: 120, height: 80 }, required: true },
      { key: 'barrier4_critical', filename: 'barrier4_critical_damage.png', size: { width: 120, height: 80 }, required: true },

      // Weapon pickups by rarity (Creative Tools for Competitor theme)
      { key: 'weapon_common', filename: 'weapon_common.png', size: { width: 32, height: 32 }, required: true },     // Basic ink pen
      { key: 'weapon_uncommon', filename: 'weapon_uncommon.png', size: { width: 32, height: 32 }, required: true }, // Digital stylus
      { key: 'weapon_rare', filename: 'weapon_rare.png', size: { width: 32, height: 32 }, required: true },         // Professional camera
      { key: 'weapon_legendary', filename: 'weapon_legendary.png', size: { width: 32, height: 32 }, required: true }, // Mini Inkie robot head

      // Weapon crate sprites (classic fallback naming)
      { key: 'weapon_crate_common', filename: 'weapon_common.png', size: { width: 32, height: 32 }, required: false },
      { key: 'weapon_crate_uncommon', filename: 'weapon_uncommon.png', size: { width: 32, height: 32 }, required: false },
      { key: 'weapon_crate_rare', filename: 'weapon_rare.png', size: { width: 32, height: 32 }, required: false },
      { key: 'weapon_crate_legendary', filename: 'weapon_legendary.png', size: { width: 32, height: 32 }, required: false },

      // Delivery vehicles
      { key: 'supply_plane', filename: 'supply_plane.png', size: { width: 96, height: 40 }, required: true },
      { key: 'parachute', filename: 'parachute.png', size: { width: 32, height: 24 }, required: true },
      { key: 'meteor', filename: 'meteor.png', size: { width: 40, height: 40 }, required: true },

      // Background layers (theme-specific)
      { key: 'background', filename: 'background.png', size: { width: 1920, height: 1080 }, required: false },
      { key: 'bg_layer1', filename: 'bg_layer1.jpg', size: { width: 1920, height: 1080 }, required: false },
      { key: 'bg_layer2', filename: 'bg_layer2.png', size: { width: 1920, height: 400 }, required: false },
      { key: 'bg_layer3', filename: 'bg_layer3.png', size: { width: 1920, height: 600 }, required: false },
      { key: 'bg_layer4', filename: 'bg_layer4.png', size: { width: 1920, height: 300 }, required: false },

      // Explosion animation frames (themed ink splats for Competitors, feathers for Brighton, etc.)
      { key: 'explosion_1', filename: 'explosion_frame01.png', size: { width: 32, height: 32 }, required: false },
      { key: 'explosion_2', filename: 'explosion_frame02.png', size: { width: 32, height: 32 }, required: false },
      { key: 'explosion_3', filename: 'explosion_frame03.png', size: { width: 32, height: 32 }, required: false },
      { key: 'explosion_4', filename: 'explosion_frame04.png', size: { width: 32, height: 32 }, required: false },

      // Alternative explosion sizes (for Competitor ink splats) - DISABLED until assets exist
      // { key: 'explosion_small', filename: 'explosion_small.png', size: { width: 32, height: 32 }, required: false },
      // { key: 'explosion_medium', filename: 'explosion_medium.png', size: { width: 48, height: 48 }, required: false },
      // { key: 'explosion_large', filename: 'explosion_large.png', size: { width: 64, height: 64 }, required: false },

      // Particle effects (optional) - Brighton: feathers, chips, debris
      { key: 'particle1', filename: 'particle1.png', size: { width: 8, height: 8 }, required: false }, // Feathers
      { key: 'particle2', filename: 'particle2.png', size: { width: 6, height: 6 }, required: false }, // Chips
      { key: 'particle3', filename: 'particle3.png', size: { width: 4, height: 4 }, required: false }  // Debris
    ];
  }

  // Get the full path for a themed asset
  getAssetPath(filename: string): string {
    if (this.currentTheme.name === 'classic') {
      return ''; // Use programmatic graphics
    }
    return this.currentTheme.assetPath + filename;
  }

  // Get theme-aware asset key with fallback to classic
  getCurrentAssetKey(baseKey: string): string {
    const theme = this.getCurrentTheme();

    // Classic theme always uses base keys, with special cases for programmatic assets
    if (theme.name === 'classic') {
      // Special case: supply plane has a different key in classic theme
      if (baseKey === 'supply_plane') {
        return 'supply_plane_classic';
      }
      return baseKey;
    }

    // Try themed asset first
    const themedKey = `${theme.name}_${baseKey}`;

    // For animation keys (ending with '_anim'), check animation existence
    if (baseKey.endsWith('_anim')) {
      if (this.hasLoadedAnimation && this.hasLoadedAnimation(themedKey)) {
        return themedKey;
      }
    } else {
      // For texture keys, check texture existence
      if (this.hasLoadedTexture && this.hasLoadedTexture(themedKey)) {
        return themedKey;
      }
    }

    // Fallback to classic asset
    return baseKey;
  }

  // Set texture and animation existence checkers (injected from Phaser scene)
  private hasLoadedTexture?: (key: string) => boolean;
  private hasLoadedAnimation?: (key: string) => boolean;

  setTextureChecker(checker: (key: string) => boolean) {
    this.hasLoadedTexture = checker;
  }

  setAnimationChecker(checker: (key: string) => boolean) {
    this.hasLoadedAnimation = checker;
  }

  // Helper method for Boot scene to create prefixed keys during loading
  getThemedAssetKey(baseKey: string, themeName: string): string {
    if (themeName === 'classic') {
      return baseKey;
    }
    return `${themeName}_${baseKey}`;
  }

  // Check if an asset exists for the current theme
  async assetExists(filename: string): Promise<boolean> {
    if (this.currentTheme.name === 'classic') {
      return true; // Always true for programmatic graphics
    }

    try {
      const response = await fetch(this.getAssetPath(filename), { method: 'HEAD' });
      return response.ok;
    } catch {
      return false;
    }
  }

  // Get runtime loadable assets (sprites that can be swapped at runtime)
  getRuntimeAssets(): AssetMapping[] {
    return this.getAssetMappings().filter(asset => {
      // Include key assets that need runtime switching
      return asset.key.includes('alien') ||
             asset.key === 'player' ||
             asset.key === 'player_rotor' ||
             asset.key.includes('explosion_') ||
             asset.key.includes('ufo') ||
             asset.key.includes('barrier') ||
             asset.key.includes('weapon_');
    });
  }
}

// Singleton instance
export const themeManager = new ThemeManager();