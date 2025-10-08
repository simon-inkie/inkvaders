import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getPlayerPosition, getInvaderFormation, getUIPositions } from '../orientation';
import { GAME_MECHANICS, GameMechanics, WEAPON_DROP_SYSTEM, WEAPON_SYSTEM, WeaponDefinition } from '../gameMechanics';
import { themeManager } from '../themes/ThemeManager';
import { getAudioManager } from '../audio/AudioManager';
import { PlayerDataManager } from './PlayerData';

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private invaders!: Phaser.Physics.Arcade.Group;
  private bullets!: Phaser.Physics.Arcade.Group;
  private alienBullets!: Phaser.Physics.Arcade.Group;
  private barriers!: Phaser.Physics.Arcade.Group;
  private explosions!: Phaser.GameObjects.Group;
  private ufos!: Phaser.Physics.Arcade.Group;
  private ufoBombs!: Phaser.Physics.Arcade.Group;
  private ufoLasers!: Phaser.Physics.Arcade.Group;
  private shockwaves!: Phaser.GameObjects.Group;

  // Flying characters (weapon drop carriers)
  private flyingCharacters!: Phaser.Physics.Arcade.Group;
  
  // Weapon drop system
  private weaponDrops!: Phaser.Physics.Arcade.Group;
  private supplyPlanes!: Phaser.Physics.Arcade.Group;
  private parachutes!: Phaser.Physics.Arcade.Group;
  private meteors!: Phaser.Physics.Arcade.Group;
  private meteorTrails!: Phaser.GameObjects.Group;
  
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private fireKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private secondaryFireKey!: Phaser.Input.Keyboard.Key; // X for secondary weapons
  // Shield abilities now use weapon slot system
  
  // Cutscene text elements
  private cutsceneWaveText?: Phaser.GameObjects.Text;
  private cutsceneReadyText?: Phaser.GameObjects.Text;
  private cutsceneSubtitleText?: Phaser.GameObjects.Text;
  
  // Mouse controls
  private mouseX = 0;
  private isMouseDown = false;

  // Mobile control zones (invisible)
  private mobileZones?: {
    leftZone?: Phaser.GameObjects.Rectangle;
    rightZone?: Phaser.GameObjects.Rectangle;
    fireZone?: Phaser.GameObjects.Rectangle;
    weaponZone?: Phaser.GameObjects.Rectangle;
  };

  // Mobile input state
  private mobileMovingLeft = false;
  private mobileMovingRight = false;
  private mobileFiring = false;

  // Mobile tutorial overlay
  private mobileTutorialOverlay?: Phaser.GameObjects.Container;

  private score = 0;
  private lives = GAME_MECHANICS.player.startingLives;
  private wave = 1;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  
  // UFO timing
  private lastUFOSpawn = 0;

  // Flying character timing
  private lastFlyingCharacterSpawn = 0;
  
  // Wave management
  private waveTransitionInProgress = false;
  private cutsceneActive = false;
  private gameStarted = false; // Prevent win condition check before first wave
  
  // Power/Energy system
  private maxPower = GAME_MECHANICS.power.maxPower;
  private currentPower = GAME_MECHANICS.power.startingPower;
  private lastFireTime = 0;
  private powerBarBg!: Phaser.GameObjects.Graphics;
  private powerBarFill!: Phaser.GameObjects.Graphics;

  // Weapon slot system
  private primaryWeapon: string | null = null;    // fullAuto, burst, spread, piercing, homing
  private secondaryWeapon: string | null = null;  // lightningChain, nuke, teleportStrike
  private activeShield: string | null = null;     // energyShield, reflectShield, phaseShield
  
  private primaryTimer: Phaser.Time.TimerEvent | null = null;
  private secondaryTimer: Phaser.Time.TimerEvent | null = null;
  private shieldTimer: Phaser.Time.TimerEvent | null = null;
  
  private powerUpUI?: Phaser.GameObjects.Text;
  private lightningChainCharges: number = 0;
  private nukeCharges: number = 0;
  private teleportStrikeCharges: number = 0;
  private timeFreezeCharges: number = 0;
  private barrierRegenCharges: number = 0;
  private timeFreezeActive: boolean = false;
  // burstCount no longer needed with new weapon system
  
  private primaryGlow?: Phaser.GameObjects.Graphics;
  private secondaryGlow?: Phaser.GameObjects.Graphics;
  private shieldGlow?: Phaser.GameObjects.Graphics;
  
  // Shield progress bar under player
  private shieldProgressBar?: Phaser.GameObjects.Graphics;
  private backgroundOverlay?: Phaser.GameObjects.Graphics; // For background fade transitions

  // Legacy support
  private get activePowerUp(): string | null {
    return this.primaryWeapon || this.secondaryWeapon;
  }
  
  // Weapon UI elements
  private primaryWeaponBarBg?: Phaser.GameObjects.Graphics;
  private primaryWeaponBarFill?: Phaser.GameObjects.Graphics;
  // Primary weapon label not currently used
  private primaryWeaponText?: Phaser.GameObjects.Text;  // Weapon name
  // Removed unused primaryWeaponLabel
  private secondaryWeaponBarBg?: Phaser.GameObjects.Graphics;
  private secondaryWeaponBarFill?: Phaser.GameObjects.Graphics;
  // Secondary weapon label not currently used
  private secondaryWeaponText?: Phaser.GameObjects.Text;  // Weapon name
  // Removed unused secondaryWeaponLabel
  private devPrimaryWeapons = ['fullAuto', 'burst', 'spread', 'piercing', 'homing'];
  private devSecondaryWeapons = ['lightningChain', 'nuke', 'teleportStrike', 'barrierRegen', 'timeFreeze'];
  private devShieldWeapons = ['energyShield', 'reflectShield', 'phaseShield'];
  private devUtilityWeapons = [];
  private devShieldIndex = 0;
  private devUtilityIndex = 0;
  private devPrimaryIndex = 0;
  private devSecondaryIndex = 0;
  private devWeaponUI?: Phaser.GameObjects.Text;

  // Theme data passed from cutscenes
  private gameTheme?: {
    theme: string;
    playerSprite: string;
    playerFiringSprite: string;
    enemySprites: string[];
    backgroundMusic?: string;
  };

  constructor() {
    super({ key: 'Game' });
  }

  shutdown() {
    // Clean up when scene shuts down
    console.log('Game scene shutting down - cleaning up');

    // Remove all keyboard bindings to prevent interference with other scenes
    if (this.input.keyboard) {
      // Disable the entire keyboard manager to stop capturing DOM events
      this.input.keyboard.enabled = false;

      // Remove all key objects created with addKey() and createCursorKeys()
      this.input.keyboard.removeAllKeys(true);

      // Remove all keyboard event listeners
      this.input.keyboard.removeAllListeners();


      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.P);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.X); // X for secondary weapons
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
      
      // Explicitly destroy key objects if they exist
      if (this.keys) {
        this.keys.left?.destroy();
        this.keys.right?.destroy();
        this.keys.up?.destroy();
        this.keys.down?.destroy();
      }
      if (this.fireKey) {
        this.fireKey.destroy();
      }
      if (this.pauseKey) {
        this.pauseKey.destroy();
      }
      if (this.secondaryFireKey) {
        this.secondaryFireKey.destroy();
      }
    }

    // Clear all timers
    this.time.removeAllEvents();

    // Clear all groups
    if (this.invaders && this.invaders.children) {
      this.invaders.clear(true, true);
    }
    if (this.bullets && this.bullets.children) {
      this.bullets.clear(true, true);
    }
    if (this.alienBullets && this.alienBullets.children) {
      this.alienBullets.clear(true, true);
    }
    if (this.weaponDrops && this.weaponDrops.children) {
      this.weaponDrops.clear(true, true);
    }
    if (this.ufos && this.ufos.children) {
      this.ufos.clear(true, true);
    }
    if (this.barriers && this.barriers.children) {
      this.barriers.clear(true, true);
    }
    if (this.supplyPlanes && this.supplyPlanes.children) {
      this.supplyPlanes.clear(true, true);
    }
    if (this.parachutes && this.parachutes.children) {
      this.parachutes.clear(true, true);
    }
    if (this.meteors && this.meteors.children) {
      this.meteors.clear(true, true);
    }
    if (this.flyingCharacters && this.flyingCharacters.children) {
      this.flyingCharacters.clear(true, true);
    }
  }

  destroy() {
    // Clean up when scene is destroyed
    console.log('Game scene destroying - cleaning up keyboard bindings');

    // Remove all keyboard bindings to prevent interference with other scenes
    if (this.input.keyboard) {
      // Disable the entire keyboard manager to stop capturing DOM events
      this.input.keyboard.enabled = false;

      // Remove all key objects created with addKey() and createCursorKeys()
      this.input.keyboard.removeAllKeys(true);

      // Remove all keyboard event listeners
      this.input.keyboard.removeAllListeners();

      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.P);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.X); // X for secondary weapons
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.input.keyboard!.removeKey(Phaser.Input.Keyboard.KeyCodes.DOWN);

      // Explicitly destroy key objects if they exist
      if (this.keys) {
        this.keys.left?.destroy();
        this.keys.right?.destroy();
        this.keys.up?.destroy();
        this.keys.down?.destroy();
      }
      if (this.fireKey) {
        this.fireKey.destroy();
      }
      if (this.pauseKey) {
        this.pauseKey.destroy();
      }
      if (this.secondaryFireKey) {
        this.secondaryFireKey.destroy();
      }
    }
  }

  create() {
    // Add themed background if available
    this.addThemedBackground();

    // Clean up existing game objects when restarting (if they exist and are valid)
    try {
      if (this.invaders && this.invaders.children) {
        this.invaders.clear(true, true); // Remove all invaders and destroy them
      }
      if (this.bullets && this.bullets.children) {
        this.bullets.clear(true, true); // Clear all bullets
      }
      if (this.alienBullets && this.alienBullets.children) {
        this.alienBullets.clear(true, true); // Clear all alien bullets
      }
      if (this.weaponDrops && this.weaponDrops.children) {
        this.weaponDrops.clear(true, true); // Clear all weapon drops
      }
      if (this.ufos && this.ufos.children) {
        this.ufos.clear(true, true); // Clear all UFOs
      }
      if (this.barriers && this.barriers.children) {
        this.barriers.clear(true, true); // Clear all barriers
      }
      if (this.supplyPlanes && this.supplyPlanes.children) {
        this.supplyPlanes.clear(true, true); // Clear supply planes
      }
      if (this.parachutes && this.parachutes.children) {
        this.parachutes.clear(true, true); // Clear parachutes
      }
      if (this.meteors && this.meteors.children) {
        this.meteors.clear(true, true); // Clear meteors
      }
      if (this.flyingCharacters && this.flyingCharacters.children) {
        this.flyingCharacters.clear(true, true); // Clear flying characters
      }
    } catch (error) {
      console.warn('Error during game object cleanup:', error);
      // Continue with game creation even if cleanup fails
    }

    // Reset persistent state
    this.score = 0;
    this.lives = GAME_MECHANICS.player.startingLives;
    this.wave = 1;

    // Reset game flow state flags
    this.waveTransitionInProgress = false;
    this.cutsceneActive = false;
    this.gameStarted = false;
    this.timeFreezeActive = false;

    // Reset spawn timers and input state
    this.lastUFOSpawn = 0;
    this.lastFlyingCharacterSpawn = 0;
    this.lastFireTime = 0;
    this.mouseX = 0;
    this.isMouseDown = false;

    // Reset theme to classic for fresh start
    themeManager.setTheme('classic');

    console.log(`Game create() - Reset to Wave ${this.wave}, Lives ${this.lives}, Score ${this.score}`);

    // Clear any existing player data for fresh lead generation each game
    PlayerDataManager.clearPlayerData();
    console.log('Player data cleared for fresh game start');

    // Reset weapon slots
    this.primaryWeapon = null;
    this.secondaryWeapon = null;
    this.activeShield = null;
    
    // Reset timers
    this.primaryTimer = null;
    this.secondaryTimer = null;
    this.shieldTimer = null;
    
    if (this.powerUpUI) this.powerUpUI.destroy();
    this.powerUpUI = this.add.text(16, 100, '', { fontSize: '20px', color: '#ffff00', fontFamily: 'monospace' }).setDepth(1000);
    
    // Reset charges
    this.lightningChainCharges = 0;
    this.nukeCharges = 0;
    this.teleportStrikeCharges = 0;
    this.timeFreezeCharges = 0;
    this.barrierRegenCharges = 0;
    // burstCount no longer needed
    
    // Clean up weapon glows and shield UI
    if (this.primaryGlow) {
      this.primaryGlow.destroy();
      this.primaryGlow = undefined;
    }
    if (this.secondaryGlow) {
      this.secondaryGlow.destroy();
      this.secondaryGlow = undefined;
    }
    if (this.shieldGlow) {
      this.shieldGlow.destroy();
      this.shieldGlow = undefined;
    }
    if (this.shieldProgressBar) {
      this.shieldProgressBar.destroy();
      this.shieldProgressBar = undefined;
    }
    if (this.backgroundOverlay) {
      this.backgroundOverlay.destroy();
      this.backgroundOverlay = undefined;
    }

    // Clear all timers that might spawn objects from previous game
    this.time.removeAllEvents();

    // Dev weapon UI
    if (this.devWeaponUI) this.devWeaponUI.destroy();
    this.devWeaponUI = this.add.text(16, 130, '', { fontSize: '16px', color: '#00bfff', fontFamily: 'monospace' }).setDepth(1000);
    if (import.meta.env.DEV) {
      // Dev hotkeys
      this.input.keyboard!.on('keydown-ONE', () => {
        const weapon = this.devPrimaryWeapons[this.devPrimaryIndex];
        const weaponDef = WEAPON_SYSTEM.getWeaponById(weapon);
        if (weaponDef) {
          this.activatePrimaryWeapon(weapon, weaponDef);
        }
      });
      this.input.keyboard!.on('keydown-TWO', () => {
        const weapon = this.devSecondaryWeapons[this.devSecondaryIndex];
        const weaponDef = WEAPON_SYSTEM.getWeaponById(weapon);
        if (weaponDef) {
          // Just equip the weapon without triggering - for color preview
          this.secondaryWeapon = weapon;

          // Set charges based on weapon (for UI display)
          if (weapon === 'lightningChain') {
            this.lightningChainCharges = weaponDef.charges || 3;
          } else if (weapon === 'nuke') {
            this.nukeCharges = weaponDef.charges || 2;
          } else if (weapon === 'teleportStrike') {
            this.teleportStrikeCharges = weaponDef.charges || 4;
          } else if (weapon === 'timeFreeze') {
            this.timeFreezeCharges = weaponDef.charges || 1;
          } else if (weapon === 'barrierRegen') {
            this.barrierRegenCharges = weaponDef.charges || 1;
          }

          console.log(`🔧 DEBUG: Equipped ${weaponDef.name} for color preview (use X to trigger)`);
        }
      });
      this.input.keyboard!.on('keydown-THREE', () => {
        const weapon = this.devShieldWeapons[this.devShieldIndex];
        const weaponDef = WEAPON_SYSTEM.getWeaponById(weapon);
        if (weaponDef) {
          this.activateShieldWeapon(weapon, weaponDef);
        }
      });
    // Key 4 handler removed - utility weapons moved to secondary slot (key 2)
      this.input.keyboard!.on('keydown-Q', () => {
        this.devPrimaryIndex = (this.devPrimaryIndex - 1 + this.devPrimaryWeapons.length) % this.devPrimaryWeapons.length;
        this.updateDevWeaponUI();
      });
      this.input.keyboard!.on('keydown-E', () => {
        this.devPrimaryIndex = (this.devPrimaryIndex + 1) % this.devPrimaryWeapons.length;
        this.updateDevWeaponUI();
      });
      this.input.keyboard!.on('keydown-Z', () => {
        this.devSecondaryIndex = (this.devSecondaryIndex - 1 + this.devSecondaryWeapons.length) % this.devSecondaryWeapons.length;
        this.updateDevWeaponUI();
      });
      
      // Shield weapon cycling (A/D keys)
      this.input.keyboard!.on('keydown-A', () => {
        this.devShieldIndex = (this.devShieldIndex - 1 + this.devShieldWeapons.length) % this.devShieldWeapons.length;
        this.updateDevWeaponUI();
      });
      this.input.keyboard!.on('keydown-D', () => {
        this.devShieldIndex = (this.devShieldIndex + 1) % this.devShieldWeapons.length;
        this.updateDevWeaponUI();
      });
      
      this.input.keyboard!.on('keydown-R', () => {
        console.log('Reducing aliens to one for cutscene testing...');
        const alienArray = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
        // Keep only the first alien, destroy the rest
        for (let i = 1; i < alienArray.length; i++) {
          alienArray[i].destroy();
        }
      });
  

      
      // Utility weapon cycling removed - weapons moved to secondary slot
      this.updateDevWeaponUI();
    }

    const dimensions = getGameDimensions();
    const playerPos = getPlayerPosition(dimensions);

    // Create player using themed asset
    const playerKey = themeManager.getCurrentAssetKey('player');
    this.player = this.physics.add.sprite(playerPos.x, playerPos.y, playerKey);
    this.player.setCollideWorldBounds(true);

    // Create groups
    this.bullets = this.physics.add.group();
    this.alienBullets = this.physics.add.group();
    this.invaders = this.physics.add.group();
    this.barriers = this.physics.add.group();
    this.explosions = this.add.group();
    this.ufos = this.physics.add.group();
    this.ufoBombs = this.physics.add.group();
    this.ufoLasers = this.physics.add.group();
    this.shockwaves = this.add.group();
    this.flyingCharacters = this.physics.add.group();

    // Weapon drop groups
    this.weaponDrops = this.physics.add.group();
    this.supplyPlanes = this.physics.add.group();
    this.parachutes = this.physics.add.group();
    this.meteors = this.physics.add.group();
    this.meteorTrails = this.add.group();

    // Create barriers (invaders will be created by the Wave 1 cutscene)
    this.createBarriers();

    // Setup input - ensure keyboard is enabled
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
      this.input.keyboard.disableGlobalCapture();
    }
    this.keys = this.input.keyboard!.createCursorKeys();
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.secondaryFireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X); // X for secondary weapons

    // Shield abilities now use weapon slot system (dev keys A/D + 3)

    // Setup mouse controls (only if enabled)
    if (CONFIG.MOUSE_CONTROLS) {
      this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        this.mouseX = pointer.x;
      });

      this.input.on('pointerdown', () => {
        this.isMouseDown = true;
      });

      this.input.on('pointerup', () => {
        this.isMouseDown = false;
      });
    }    

    // Setup collisions
    this.physics.add.overlap(this.bullets, this.invaders, this.hitInvader as any, undefined, this);
    this.physics.add.overlap(this.player, this.invaders, this.playerHit as any, undefined, this);
    this.physics.add.overlap(this.bullets, this.barriers, this.hitBarrier as any, undefined, this);
    this.physics.add.overlap(this.alienBullets, this.player, this.playerHitByBullet as any, undefined, this);
    this.physics.add.overlap(this.alienBullets, this.barriers, this.hitBarrier as any, undefined, this);
    
    // UFO collisions
    this.physics.add.overlap(this.bullets, this.ufos, this.hitUFO as any, undefined, this);
    this.physics.add.overlap(this.ufoBombs, this.player, this.playerHitByBomb as any, undefined, this);
    this.physics.add.overlap(this.ufoBombs, this.barriers, this.bombHitBarrier as any, undefined, this);
    this.physics.add.overlap(this.ufoLasers, this.player, this.playerHitByLaser as any, undefined, this);
    this.physics.add.overlap(this.ufoLasers, this.barriers, this.laserHitBarrier as any, undefined, this);

    // Flying character collisions
    this.physics.add.overlap(this.bullets, this.flyingCharacters, this.hitFlyingCharacter as any, undefined, this);

    // Weapon drop collisions
    this.physics.add.overlap(this.player, this.weaponDrops, this.collectWeaponDrop as any, undefined, this);
    


    // Create UI
    this.createUI();

    // Add Inkie logo at top center
    const logo = this.add.image(dimensions.width / 2, 40, 'inkie-logo');
    logo.setScale(0.4);
    logo.setDepth(1000);
    logo.setInteractive({ useHandCursor: true });

    // Logo hover effects and click handler
    logo.on('pointerover', () => logo.setScale(0.45));
    logo.on('pointerout', () => logo.setScale(0.4));
    logo.on('pointerdown', () => {
      window.open('https://inkie.ink/sign-up', '_blank');
    });


    // Create weapon UI
    this.createWeaponUI();

    // Wave 1 starts with classic theme, i360 cutscene happens after completion
    this.time.delayedCall(500, () => {
      this.showWaveCutscene(true);
    });

    console.log('Game scene loaded');
  }


  createInvaders() {
    const dimensions = getGameDimensions();
    const formation = getInvaderFormation(dimensions);
    const startX = (dimensions.width - (formation.cols * formation.spacing)) / 2;

    for (let row = 0; row < formation.rows; row++) {
      for (let col = 0; col < formation.cols; col++) {
        const x = startX + (col * formation.spacing);
        let y = formation.startY;
        if (row === 0) {
          y += row * 41; // Green
        } else if (row <= 2) {
          y += row * 46; // Blue
        } else {
          y += row * 45; // Purple
        }
        
        // Theme-aware sprite selection using new generic asset lookup
        let invaderType: string;
        let animKey: string;
        let points: number;

        if (row <= 1) {
          // Top 2 rows - Type 2 aliens (highest value)
          invaderType = themeManager.getCurrentAssetKey('alien2_frame01');
          animKey = themeManager.getCurrentAssetKey('alien2_anim');
          // Fallback to classic green if themed asset doesn't exist
          if (!this.textures.exists(invaderType)) {
            invaderType = 'invader_green_1';
            animKey = 'invader_green_anim';
          }
          points = GAME_MECHANICS.wave.pointValues.green;
        } else if (row <= 4) {
          // Middle 3 rows - Type 3 aliens (medium value)
          invaderType = themeManager.getCurrentAssetKey('alien3_frame01');
          animKey = themeManager.getCurrentAssetKey('alien3_anim');
          // Fallback to classic blue if themed asset doesn't exist
          if (!this.textures.exists(invaderType)) {
            invaderType = 'invader_blue_1';
            animKey = 'invader_blue_anim';
          }
          points = GAME_MECHANICS.wave.pointValues.blue;
        } else {
          // Bottom 4+ rows - Type 1 aliens (lowest value)
          invaderType = themeManager.getCurrentAssetKey('alien1_frame01');
          animKey = themeManager.getCurrentAssetKey('alien1_anim');
          // Fallback to classic purple if themed asset doesn't exist
          if (!this.textures.exists(invaderType)) {
            invaderType = 'invader_purple_1';
            animKey = 'invader_purple_anim';
          }
          points = GAME_MECHANICS.wave.pointValues.purple;
        }

        const invader = this.physics.add.sprite(x, y, invaderType);
        // Start animation if it exists
        console.log(`👾 Created alien row ${row}: texture=${invaderType}, anim=${animKey}, animExists=${this.anims.exists(animKey)}`);
        if (this.anims.exists(animKey)) {
          invader.play(animKey);
          console.log(`▶️ Started animation ${animKey} on alien`);
        } else {
          console.log(`❌ Animation ${animKey} doesn't exist`);
        }
        
        // Initialize invader data properly
        invader.setData('direction', 1);
        invader.setData('canShoot', false); // Prevent immediate shooting
        invader.setData('points', points);
        invader.setData('type', invaderType);
        invader.setData('isCircular', false); // Regular aliens move linearly

        this.invaders.add(invader);
      }
    }
  }

  createBarriers(barrierWidth: number = 120, barrierHeight: number = 80, yoffset: number = 180) {
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    //const barrierWidth = 120; // Updated to match new barrier asset size
    //const barrierHeight = 80;
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - yoffset;

    const currentTheme = themeManager.getCurrentTheme();

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing));

      // Try to use themed barrier assets first with theme-aware lookup
      const baseBarrierKey = `barrier${i + 1}_intact`;
      const barrierKey = themeManager.getCurrentAssetKey(baseBarrierKey);

      if (currentTheme.name !== 'classic') {
        // For themed modes, always create a single large barrier sprite
        let textureToUse = barrierKey;

        if (!this.textures.exists(barrierKey)) {
          // If the specific barrier doesn't exist, try to use any available barrier
          textureToUse = 'barrier_block'; // Will be overridden below if we find a themed one

          // Check if any other themed barrier textures exist we can reuse
          for (let j = 1; j <= 4; j++) {
            const altBarrierBase = `barrier${j}_intact`;
            const altBarrier = themeManager.getCurrentAssetKey(altBarrierBase);
            if (this.textures.exists(altBarrier)) {
              textureToUse = altBarrier;
              break;
            }
          }
        }

        const barrier = this.physics.add.sprite(barrierX + barrierWidth/2, barrierY + barrierHeight/2, textureToUse);
        barrier.body.setImmovable(true);
        barrier.setData('health', 1000); // Full health (10 hits x 100 damage each)
        barrier.setData('barrierIndex', i);
        this.barriers.add(barrier);

        if (this.textures.exists(barrierKey)) {
          console.log(`Created themed barrier ${i + 1}: ${barrierKey}`);
        } else {
          console.log(`Created barrier ${i + 1} using fallback texture: ${textureToUse}`);
        }
      } else {
        // Classic theme: use small block barriers
        console.log(`Creating classic block barrier ${i + 1}`);
        for (let row = 0; row < 8; row++) {
          for (let col = 0; col < 10; col++) {
            // Skip blocks to create arch shape
            if (row >= 5 && col >= 3 && col <= 6) continue; // Bottom arch opening
            if (row >= 6 && col >= 2 && col <= 7) continue; // Wider opening

            const blockX = barrierX + (col * 8);
            const blockY = barrierY + (row * 8);

            const block = this.physics.add.sprite(blockX, blockY, 'barrier_block');
            block.body.setImmovable(true);
            this.barriers.add(block);
          }
        }
      }
    }
  }


  createUI() {
    const dimensions = getGameDimensions();
    const ui = getUIPositions(dimensions);

    this.scoreText = this.add.text(ui.score.x, ui.score.y, `Score: ${this.score}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });

    this.livesText = this.add.text(ui.lives.x, ui.lives.y, `Lives: ${this.lives}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });

    this.waveText = this.add.text(ui.wave.x, ui.wave.y, `Wave: ${this.wave}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(1, 0);

    // Create power bar
    this.createPowerBar(dimensions);

    // Create mobile controls if on mobile device
    if (this.isMobileDevice()) {
      this.mobileZones = {};
      this.createMobileZones(dimensions);
      this.showMobileTutorial();
    } else {
      // Show keyboard controls hint for desktop
      this.add.text(dimensions.width / 2, dimensions.height - 16, 'Right Arrow = Right, Left Arrow = Left, Space = Primary Weapon, X = Secondary Weapon', {
        fontSize: '14px',
        color: '#666666',
        fontFamily: 'monospace'
      }).setOrigin(0.5);
    }
  }

  createPowerBar(dimensions: { width: number; height: number }) {
    const barWidth = 200;
    const barHeight = 12;
    const barX = 16;
    const isPortrait = dimensions.width < dimensions.height;
    // Position based on orientation - above weapon bars in portrait mode
    const barY = isPortrait ? dimensions.height - 360 : dimensions.height - 40;
    
    // Background
    this.powerBarBg = this.add.graphics();
    this.powerBarBg.fillStyle(0x333333);
    this.powerBarBg.fillRect(barX, barY, barWidth, barHeight);
    this.powerBarBg.lineStyle(2, 0x666666);
    this.powerBarBg.strokeRect(barX, barY, barWidth, barHeight);
    
    // Fill
    this.powerBarFill = this.add.graphics();
    this.updatePowerBar();
    
    // Label
    this.add.text(barX, barY - 20, 'POWER', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });
  }

  updatePowerBar() {
    this.powerBarFill.clear();
    const barWidth = 200;
    const barHeight = 12;
    const barX = 16;
    const dimensions = getGameDimensions();
    const barY = dimensions.isPortrait ? dimensions.height - 360 : dimensions.height - 40; // Match createPowerBar
    
    const fillWidth = (this.currentPower / this.maxPower) * barWidth;
    
    // Color based on power level
    let fillColor = 0x00ff00; // Green
    if (this.currentPower < 30) {
      fillColor = 0xff0000; // Red
    } else if (this.currentPower < 60) {
      fillColor = 0xffff00; // Yellow
    }
    
    this.powerBarFill.fillStyle(fillColor);
    this.powerBarFill.fillRect(barX, barY, fillWidth, barHeight);
  }

  private isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
           (window.innerWidth <= 768 && window.innerHeight <= 1024);
  }

  createMobileZones(dimensions: { width: number; height: number }) {
    const zoneAlpha = 0.01; // Nearly invisible for debugging

    // Left edge zone for left movement (left 25% of screen, full height)
    this.mobileZones!.leftZone = this.add.rectangle(
      dimensions.width * 0.125, dimensions.height * 0.5,
      dimensions.width * 0.25, dimensions.height, 0x00ff00, zoneAlpha
    );
    this.mobileZones!.leftZone.setInteractive();
    this.mobileZones!.leftZone.setDepth(50);

    // Right edge zone for right movement (right 25% of screen, full height)
    this.mobileZones!.rightZone = this.add.rectangle(
      dimensions.width * 0.875, dimensions.height * 0.5,
      dimensions.width * 0.25, dimensions.height, 0xff0000, zoneAlpha
    );
    this.mobileZones!.rightZone.setInteractive();
    this.mobileZones!.rightZone.setDepth(50);

    // Bottom center zone for firing (bottom 50% of screen, center 60%)
    this.mobileZones!.fireZone = this.add.rectangle(
      dimensions.width * 0.5, dimensions.height * 0.75,
      dimensions.width * 0.6, dimensions.height * 0.5, 0x0000ff, zoneAlpha
    );
    this.mobileZones!.fireZone.setInteractive();
    this.mobileZones!.fireZone.setDepth(50);

    // Top center zone for secondary weapon (top 50% of screen, center 60%)
    this.mobileZones!.weaponZone = this.add.rectangle(
      dimensions.width * 0.5, dimensions.height * 0.25,
      dimensions.width * 0.6, dimensions.height * 0.5, 0xff00ff, zoneAlpha
    );
    this.mobileZones!.weaponZone.setInteractive();
    this.mobileZones!.weaponZone.setDepth(50);

    // Set up event handlers
    this.setupMobileZones();
  }

  setupMobileZones() {
    if (!this.mobileZones) return;

    // Movement zones
    this.mobileZones.leftZone!.on('pointerdown', () => { this.mobileMovingLeft = true; });
    this.mobileZones.leftZone!.on('pointerup', () => { this.mobileMovingLeft = false; });
    this.mobileZones.leftZone!.on('pointerout', () => { this.mobileMovingLeft = false; });

    this.mobileZones.rightZone!.on('pointerdown', () => { this.mobileMovingRight = true; });
    this.mobileZones.rightZone!.on('pointerup', () => { this.mobileMovingRight = false; });
    this.mobileZones.rightZone!.on('pointerout', () => { this.mobileMovingRight = false; });

    // Fire zone
    this.mobileZones.fireZone!.on('pointerdown', () => { this.mobileFiring = true; });
    this.mobileZones.fireZone!.on('pointerup', () => { this.mobileFiring = false; });

    // Weapon zone (secondary weapon)
    this.mobileZones.weaponZone!.on('pointerdown', () => { this.triggerSecondaryWeapon(); });
  }

  showMobileTutorial() {
    const dimensions = getGameDimensions();

    // Create tutorial overlay
    this.mobileTutorialOverlay = this.add.container(0, 0);

    // Semi-transparent background
    const bg = this.add.rectangle(dimensions.width / 2, dimensions.height / 2,
      dimensions.width, dimensions.height, 0x000000, 0.8);
    this.mobileTutorialOverlay.add(bg);

    // Left zone indicator (full height)
    const leftZone = this.add.rectangle(dimensions.width * 0.125, dimensions.height * 0.5,
      dimensions.width * 0.25, dimensions.height, 0x00ff00, 0.3);
    leftZone.setStrokeStyle(3, 0x00ff00);
    this.mobileTutorialOverlay.add(leftZone);

    const leftText = this.add.text(dimensions.width * 0.125, dimensions.height * 0.5,
      'MOVE\nLEFT', { fontSize: '24px', color: '#ffffff', align: 'center' });
    leftText.setOrigin(0.5);
    this.mobileTutorialOverlay.add(leftText);

    // Right zone indicator (full height)
    const rightZone = this.add.rectangle(dimensions.width * 0.875, dimensions.height * 0.5,
      dimensions.width * 0.25, dimensions.height, 0xff0000, 0.3);
    rightZone.setStrokeStyle(3, 0xff0000);
    this.mobileTutorialOverlay.add(rightZone);

    const rightText = this.add.text(dimensions.width * 0.875, dimensions.height * 0.5,
      'MOVE\nRIGHT', { fontSize: '24px', color: '#ffffff', align: 'center' });
    rightText.setOrigin(0.5);
    this.mobileTutorialOverlay.add(rightText);

    // Fire zone indicator (bottom 50% height)
    const fireZone = this.add.rectangle(dimensions.width * 0.5, dimensions.height * 0.75,
      dimensions.width * 0.5, dimensions.height * 0.5, 0x0000ff, 0.3);
    fireZone.setStrokeStyle(3, 0x0000ff);
    this.mobileTutorialOverlay.add(fireZone);

    const fireText = this.add.text(dimensions.width * 0.5, dimensions.height * 0.75,
      'FIRE', { fontSize: '32px', color: '#ffffff' });
    fireText.setOrigin(0.5);
    this.mobileTutorialOverlay.add(fireText);

    // Weapon zone indicator (top 50% height)
    const weaponZone = this.add.rectangle(dimensions.width * 0.5, dimensions.height * 0.25,
      dimensions.width * 0.5, dimensions.height * 0.5, 0xff00ff, 0.3);
    weaponZone.setStrokeStyle(3, 0xff00ff);
    this.mobileTutorialOverlay.add(weaponZone);

    const weaponText = this.add.text(dimensions.width * 0.5, dimensions.height * 0.25,
      'SECONDARY\nWEAPON', { fontSize: '20px', color: '#ffffff', align: 'center' });
    weaponText.setOrigin(0.5);
    this.mobileTutorialOverlay.add(weaponText);

    // Title
    const title = this.add.text(dimensions.width / 2, dimensions.height * 0.05,
      'MOBILE CONTROLS', { fontSize: '36px', color: '#ffff00' });
    title.setOrigin(0.5);
    this.mobileTutorialOverlay.add(title);

    // Tap to continue
    const continueText = this.add.text(dimensions.width / 2, dimensions.height * 0.95,
      'Tap anywhere to continue', { fontSize: '20px', color: '#cccccc' });
    continueText.setOrigin(0.5);
    this.mobileTutorialOverlay.add(continueText);

    // Make overlay interactive to dismiss
    bg.setInteractive();
    bg.on('pointerdown', () => {
      this.hideMobileTutorial();
    });

    this.mobileTutorialOverlay.setDepth(1000);
  }

  hideMobileTutorial() {
    if (this.mobileTutorialOverlay) {
      this.mobileTutorialOverlay.destroy();
      this.mobileTutorialOverlay = undefined;
    }
  }

  triggerSecondaryWeapon() {
    // Trigger secondary weapon (X key functionality)
    if (this.secondaryWeapon === 'lightningChain' && this.lightningChainCharges > 0) {
      this.triggerLightningChain();
      this.lightningChainCharges--;
      if (this.lightningChainCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'nuke' && this.nukeCharges > 0) {
      this.triggerNuke();
      this.nukeCharges--;
      if (this.nukeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'teleportStrike' && this.teleportStrikeCharges > 0) {
      this.triggerTeleportStrike();
      this.teleportStrikeCharges--;
      if (this.teleportStrikeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'timeFreeze' && this.timeFreezeCharges > 0) {
      this.activateTimeFreezePowerUp();
      this.timeFreezeCharges--;
      if (this.timeFreezeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'barrierRegen' && this.barrierRegenCharges > 0) {
      this.activateBarrierRegenPowerUp();
      this.barrierRegenCharges--;
      if (this.barrierRegenCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    }
  }

  update() {
    // Only allow player movement if game is started and player exists (prevents movement during game over and cutscenes)
    if (this.gameStarted && this.player && this.player.body) {
      // Player movement (keyboard OR mouse OR mobile)
      let moving = false;

      // Keyboard controls
      if (this.keys.left?.isDown) {
        this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
        moving = true;
      } else if (this.keys.right?.isDown) {
        this.player.setVelocityX(CONFIG.PLAYER_SPEED);
        moving = true;
      }

      // Mobile controls (override keyboard if active)
      if (this.mobileMovingLeft) {
        this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
        moving = true;
      } else if (this.mobileMovingRight) {
        this.player.setVelocityX(CONFIG.PLAYER_SPEED);
        moving = true;
      }


      // Mouse controls (override keyboard if mouse is active and enabled)
      if (CONFIG.MOUSE_CONTROLS && this.mouseX > 0) {
      const targetX = this.mouseX;
      const currentX = this.player.x;
      const diff = targetX - currentX;

      if (Math.abs(diff) > 5) { // Dead zone to prevent jittering
        if (diff > 0) {
          this.player.setVelocityX(CONFIG.PLAYER_SPEED);
        } else {
          this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
        }
        moving = true;
      }
    }

      // Stop if not moving
      if (!moving) {
        this.player.setVelocityX(0);
      }
    } // End gameStarted and player exists check

    // Firing (keyboard OR mouse OR mobile) - now allowed during cutscenes
  if (Phaser.Input.Keyboard.JustDown(this.fireKey) || (CONFIG.MOUSE_CONTROLS && this.isMouseDown) || this.mobileFiring) {
    if (this.activePowerUp === 'fullAuto') {
      // Full auto: handled by holding fire, see below
    } else if (this.activePowerUp === 'burst') {
      this.triggerBurstFire();
    } else {
      this.tryFireBullet();
      if (CONFIG.MOUSE_CONTROLS) {
        this.isMouseDown = false; // Prevent rapid fire from held mouse
      }
      if (this.mobileFiring) {
        this.mobileFiring = false; // Prevent rapid fire from held mobile button
      }
    }
  }
  // Full auto: continuous fire while held - now allowed during cutscenes
  if (this.activePowerUp === 'fullAuto') {
    if ((this.fireKey.isDown || (CONFIG.MOUSE_CONTROLS && this.isMouseDown) || this.mobileFiring)) {
      const now = this.time.now;
      if (!this.lastFireTime || now - this.lastFireTime > 100) { // 100ms = 10 shots/sec
        if (this.currentPower >= 8) { // Reduced from 10 to 8
          this.tryFireBullet(3); // Less power drain
        }
      }
    }
  }

    // Move invaders (simple back and forth)
    this.moveInvaders();

    // Move flying characters (circular patterns)
    this.moveFlyingCharacters();

    // Alien shooting logic
    this.handleAlienShooting();

    // UFO spawning and management
    this.handleUFOs();

    // Flying character spawning and management
    this.handleFlyingCharacters();

    // Weapon drop system
    this.handleWeaponDrops();
    
    // Power regeneration
    this.handlePowerRegeneration();

    // Clean up bullets that go off screen and handle homing
    this.bullets.children.entries.forEach((bullet) => {
      const b = bullet as Phaser.Physics.Arcade.Sprite;
      
      // Handle homing bullets
      if (b.getData('isHomingBullet')) {
        const target = b.getData('homingTarget') as Phaser.Physics.Arcade.Sprite;
        if (target && target.active) {
          // Calculate direction to target
          const angle = Phaser.Math.Angle.Between(b.x, b.y, target.x, target.y);
          const speed = CONFIG.BULLET_SPEED;
          b.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        } else {
          // Find new target if current one is gone
          const newTarget = this.findNearestInvader(b);
          b.setData('homingTarget', newTarget);
        }
      }
      
      if (b.y < 0) {
        // Check if it's a nuke missile hitting the top
        if (b.getData('isNukeMissile')) {
          this.detonateNuke(b.x, 50); // Detonate near top of screen
        }
        b.destroy();
      }
    });

    // Clean up alien bullets that go off screen
    this.alienBullets.children.entries.forEach((bullet) => {
      const b = bullet as Phaser.Physics.Arcade.Sprite;
      if (b.y > this.cameras.main.height) {
        b.destroy();
      }
    });

    // Clean up UFO bombs that go off screen
    this.ufoBombs.children.entries.forEach((bomb) => {
      const b = bomb as Phaser.Physics.Arcade.Sprite;
      if (b.y > this.cameras.main.height) {
        b.destroy();
      }
    });

    // Clean up UFO lasers that go off screen
    this.ufoLasers.children.entries.forEach((laser) => {
      const l = laser as Phaser.Physics.Arcade.Sprite;
      if (l.y > this.cameras.main.height) {
        l.destroy();
      }
    });

    // Clean up UFOs that go off screen
    this.ufos.children.entries.forEach((ufo) => {
      const u = ufo as Phaser.Physics.Arcade.Sprite;
      if (u.x < -200 || u.x > this.cameras.main.width + 200) {
        u.destroy();
      }
    });

    // Check win condition (only after game has started)
    if (this.gameStarted && this.invaders.children.size === 0 && !this.waveTransitionInProgress) {
      console.log('All invaders destroyed - triggering next wave');
      this.nextWave();
    }
    
    // Debug: Log remaining invaders every few seconds
    if (Math.floor(this.time.now / 3000) !== Math.floor((this.time.now - 16) / 3000)) {
      if (this.invaders.children.size > 0) {
        console.log(`${this.invaders.children.size} invaders remaining, UFOs: ${this.ufos.children.size}, transition: ${this.waveTransitionInProgress}`);
      }
    }





    // Pause
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.pause();
      // Could add pause menu here
    }


  // Secondary weapons (X)
  if (Phaser.Input.Keyboard.JustDown(this.secondaryFireKey)) {
    if (this.secondaryWeapon === 'lightningChain' && this.lightningChainCharges > 0) {
      // Play secondary weapon sound
      try {
        getAudioManager().playerShootSecondary();
      } catch (e) {
        // Audio manager not ready yet - ignore
      }
      this.triggerLightningChain();
      this.lightningChainCharges--;
      if (this.lightningChainCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'nuke' && this.nukeCharges > 0) {
      // Play secondary weapon sound
      try {
        getAudioManager().playerShootSecondary();
      } catch (e) {
        // Audio manager not ready yet - ignore
      }
      this.triggerNuke();
      this.nukeCharges--;
      if (this.nukeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'teleportStrike' && this.teleportStrikeCharges > 0) {
      // Play secondary weapon sound
      try {
        getAudioManager().playerShootSecondary();
      } catch (e) {
        // Audio manager not ready yet - ignore
      }
      this.triggerTeleportStrike();
      this.teleportStrikeCharges--;
      if (this.teleportStrikeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'timeFreeze' && this.timeFreezeCharges > 0) {
      // Play secondary weapon sound
      try {
        getAudioManager().playerShootSecondary();
      } catch (e) {
        // Audio manager not ready yet - ignore
      }
      this.activateTimeFreezePowerUp();
      this.timeFreezeCharges--;
      if (this.timeFreezeCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    } else if (this.secondaryWeapon === 'barrierRegen' && this.barrierRegenCharges > 0) {
      // Play secondary weapon sound
      try {
        getAudioManager().playerShootSecondary();
      } catch (e) {
        // Audio manager not ready yet - ignore
      }
      this.activateBarrierRegenPowerUp();
      this.barrierRegenCharges--;
      if (this.barrierRegenCharges <= 0) {
        this.secondaryWeapon = null;
        this.clearWeaponGlow('secondary');
        if (this.powerUpUI) this.powerUpUI.setText('');
      }
    }
  }

    // Update weapon UI
    this.updateWeaponUI();

    // Update shield glow position to follow player (primary/secondary use quick flash now)
    if (this.shieldGlow) {
      this.shieldGlow.x = this.player.x;
      this.shieldGlow.y = this.player.y;
    }
    
    // Update shield progress bar
    this.updateShieldProgressBar();

    // Dev hotkeys removed - use number keys (1,2,3) to equip weapons instead
  }

  tryFireBullet(powerOverride?: number) {
    const currentTime = this.time.now;
    
    // Check firing cooldown and power
    if (currentTime - this.lastFireTime < GAME_MECHANICS.power.minFireDelay) {
      return; // Too soon since last shot
    }
    
    const cost = powerOverride ?? GAME_MECHANICS.power.firePowerCost;
    if (this.currentPower < cost) {
      return; // Not enough power
    }
    
    // Fire bullet
    this.fireBullet();
    
    // Consume power and update timing
    this.currentPower -= cost;
    this.lastFireTime = currentTime;
    this.updatePowerBar();
  }

  fireBullet() {
    // Play shooting sound
    try {
      getAudioManager().playerShoot();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Show rotor animation flash
    this.showRotorFlash();

    // Use primary weapon if available
    if (this.primaryWeapon === 'spread') {
      this.fireSpreadBullets();
    } else if (this.primaryWeapon === 'piercing') {
      this.firePiercingBullet();
    } else if (this.primaryWeapon === 'homing') {
      this.fireHomingBullet();
    } else if (this.primaryWeapon === 'burst') {
      this.triggerBurstFire();
    } else {
      // Normal bullet (or fullAuto handled in update loop)
      const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
      this.bullets.add(bullet);
      bullet.setVelocityY(-CONFIG.BULLET_SPEED);
      bullet.body.setSize(4, 10);
    }
  }

  showRotorFlash() {
    // Get themed player_rotor asset key
    const rotorKey = themeManager.getCurrentAssetKey('player_rotor');

    // Only show rotor animation if the asset exists
    if (this.textures.exists(rotorKey)) {
      // Store original texture
      const originalTexture = this.player.texture.key;

      // Switch to rotor texture briefly
      this.player.setTexture(rotorKey);

      // Switch back to normal player texture after 100ms
      this.time.delayedCall(100, () => {
        if (this.player && this.player.active) {
          this.player.setTexture(originalTexture);
        }
      });
    }
  }

  fireSpreadBullets() {
    // Fire 3 bullets in a spread pattern - narrower angles for portrait mode
    const angles = [-0.15, 0, 0.15]; // Reduced from 0.3 to 0.15 radians for tighter spread
    angles.forEach(angle => {
      const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
      bullet.setTint(0xff8800); // Orange tint for spread bullets
      this.bullets.add(bullet);
      
      const velocityX = Math.sin(angle) * CONFIG.BULLET_SPEED;
      const velocityY = -Math.cos(angle) * CONFIG.BULLET_SPEED;
      bullet.setVelocity(velocityX, velocityY);
      bullet.body.setSize(4, 10);
    });
  }

  firePiercingBullet() {
    const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
    bullet.setTint(0xff4400); // Red tint for piercing bullets
    bullet.setScale(1.3); // Slightly bigger
    bullet.setData('isPiercingBullet', true);
    this.bullets.add(bullet);
    bullet.setVelocityY(-CONFIG.BULLET_SPEED * 1.1); // Slightly faster
    bullet.body.setSize(4, 10);
  }

  fireHomingBullet() {
    const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
    bullet.setTint(0x8800ff); // Purple tint for homing bullets
    bullet.setData('isHomingBullet', true);
    bullet.setData('homingTarget', this.findNearestInvader(bullet));
    this.bullets.add(bullet);
    bullet.setVelocityY(-CONFIG.BULLET_SPEED);
    bullet.body.setSize(4, 10);
  }

  findNearestInvader(bullet: Phaser.Physics.Arcade.Sprite): Phaser.Physics.Arcade.Sprite | null {
    let nearest: Phaser.Physics.Arcade.Sprite | null = null;
    let nearestDistance = Infinity;

    this.invaders.children.entries.forEach(invader => {
      const inv = invader as Phaser.Physics.Arcade.Sprite;
      const distance = Phaser.Math.Distance.Between(bullet.x, bullet.y, inv.x, inv.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = inv;
      }
    });

    return nearest;
  }

  handlePowerRegeneration() {
    // Regenerate power over time (scales with wave difficulty)
    if (this.currentPower < this.maxPower) {
      const regenRate = GameMechanics.getPowerRegenRate(this.wave);
      this.currentPower += (regenRate * this.game.loop.delta) / 1000;
      this.currentPower = Math.min(this.currentPower, this.maxPower);
      this.updatePowerBar();
    }
  }

  moveInvaders() {
    // Don't move during time freeze
    if (this.timeFreezeActive) return;
    
    const dimensions = getGameDimensions();
    const alienSpeed = GameMechanics.getAlienSpeed(this.wave);
    
    this.invaders.children.entries.forEach((invader) => {
      const inv = invader as Phaser.Physics.Arcade.Sprite;

      // All regular aliens use linear movement
      const direction = inv.getData('direction') || 1;
      inv.x += alienSpeed * direction;

      if (inv.x > dimensions.width - 50 || inv.x < 50) {
        inv.setData('direction', -direction);
        inv.y += GAME_MECHANICS.aliens.dropDistance;
      }
    });
  }

  getAllEnemies(): Phaser.Physics.Arcade.Sprite[] {
    // Generic function to get all enemy types for weapons
    const allEnemies: Phaser.Physics.Arcade.Sprite[] = [];

    // Add regular aliens
    this.invaders.children.entries.forEach(alien => {
      allEnemies.push(alien as Phaser.Physics.Arcade.Sprite);
    });

    // Add UFOs
    this.ufos.children.entries.forEach(ufo => {
      allEnemies.push(ufo as Phaser.Physics.Arcade.Sprite);
    });

    // Add flying characters
    this.flyingCharacters.children.entries.forEach(char => {
      allEnemies.push(char as Phaser.Physics.Arcade.Sprite);
    });

    return allEnemies;
  }

  getEnemyPoints(enemy: Phaser.Physics.Arcade.Sprite): number {
    // Determine points based on enemy type
    if (this.ufos.children.entries.includes(enemy)) {
      return 500; // UFO points
    } else if (this.flyingCharacters.children.entries.includes(enemy)) {
      return 100; // Flying character points
    } else {
      return enemy.getData('points') || 10; // Regular alien points
    }
  }

  moveFlyingCharacters() {
    // Don't move during time freeze
    if (this.timeFreezeActive) return;

    const dimensions = getGameDimensions();

    this.flyingCharacters.children.entries.forEach((character) => {
      const char = character as Phaser.Physics.Arcade.Sprite;

      if (char.getData('isCircular')) {
        // Circular movement for flying characters
        const originalX = char.getData('originalX');
        const originalY = char.getData('originalY');
        const radius = char.getData('circleRadius');
        const speed = char.getData('circleSpeed');
        let phase = char.getData('circlePhase');

        // Update phase for circular motion
        phase += speed * 0.03; // Slightly faster than aliens for more dynamic movement
        char.setData('circlePhase', phase);

        // Calculate new position in a large elliptical pattern with horizontal drift
        const driftSpeed = 30; // Pixels per second horizontal drift
        const driftX = originalX + ((this.time.now - char.getData('spawnTime')) * driftSpeed * 0.001);

        const newX = driftX + Math.cos(phase) * radius;
        const newY = originalY + Math.sin(phase) * radius * 0.5; // Elliptical for interesting pattern

        // Debug position every few seconds
        if (Math.floor(this.time.now / 2000) !== Math.floor((this.time.now - 16) / 2000)) {
          console.log(`🔄 Flying character position: (${newX.toFixed(0)}, ${newY.toFixed(0)}), drift: ${driftX.toFixed(0)}, phase: ${phase.toFixed(2)}`);
        }

        char.x = newX;
        char.y = newY;

        // Remove flying character only when it goes off screen (no time limit)
        if (char.x < -100 || char.x > dimensions.width + 100 || char.y < -50) {
          char.destroy();
        }
      }
    });
  }

  hitInvader(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, invader: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const bulletSprite = bullet as Phaser.Physics.Arcade.Sprite;
    const inv = invader as Phaser.Physics.Arcade.Sprite;

    // During cutscenes, bullets pass through enemies without causing damage
    if (this.cutsceneActive) {
      console.log('🎬 Cutscene active: bullet passes through enemy without damage');
      return; // Don't destroy bullet or enemy during cutscenes
    }

    // Debug: Check if this is a reflected bullet
    if (bulletSprite.getData('isReflectedBullet')) {
      console.log('🔄 REFLECTED BULLET HIT ALIEN! Position:', bulletSprite.x, bulletSprite.y);
    }
    
    // Check if this is a lightning bullet
    if (bulletSprite.getData('isLightningBullet')) {
      // Trigger chain lightning from this enemy to all enemy types
      const allEnemies = this.getAllEnemies();
      this.createLightningChain(inv, allEnemies, 0, 4); // Max 4 jumps
      bulletSprite.destroy();
      return; // Lightning chain handles the destruction and scoring
    }
    
    // Check if this is a nuke missile
    if (bulletSprite.getData('isNukeMissile')) {
      // Detonate nuke at this location
      this.detonateNuke(bulletSprite.x, bulletSprite.y);
      bulletSprite.destroy();
      return; // Nuke handles all destruction and scoring
    }
    
    // Get points from invader data
    const points = inv.getData('points') || 10;
    
    // Create explosion at invader position
    this.createExplosion(inv.x, inv.y);

    // Play alien destruction sound
    try {
      getAudioManager().alienDestroy();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Create context-specific particles based on alien type
    this.createAlienParticles(inv);

    inv.destroy();
    
    this.score += points;
    this.scoreText.setText(`Score: ${this.score}`);
    
    // Check if this is a piercing bullet - don't destroy it
    if (!bulletSprite.getData('isPiercingBullet')) {
      bulletSprite.destroy();
    }
    
    // Debug: Log remaining invader count
    console.log(`Invader destroyed! Remaining: ${this.invaders.children.size}`);
  }

  hitBarrier(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const bulletSprite = bullet as Phaser.Physics.Arcade.Sprite;
    const barrierSprite = barrier as Phaser.Physics.Arcade.Sprite;

    // Destroy the bullet
    bulletSprite.destroy();

    // Play barrier hit sound using explosion sounds
    try {
      getAudioManager().alienDestroy(); // This uses alternating explosion1/explosion2
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    const currentTheme = themeManager.getCurrentTheme();

    // If it's a themed barrier with damage states
    if (currentTheme.name !== 'classic' && barrierSprite.getData('barrierIndex') !== undefined) {
      const barrierIndex = barrierSprite.getData('barrierIndex');
      const currentHealth = barrierSprite.getData('health') || 1000;
      const newHealth = currentHealth - 100; // 10 hits to destroy (1000 -> 900 -> 800 -> ... -> 100 -> 0)

      if (newHealth <= 0) {
        // Create massive destruction effects before destroying
        this.createMassiveExplosion(barrierSprite.x, barrierSprite.y);

        // Barrier completely destroyed
        barrierSprite.destroy();
        console.log(`Barrier ${barrierIndex + 1} destroyed!`);
      } else {
        // Update damage state
        barrierSprite.setData('health', newHealth);

        let damageState = 'intact';
        if (newHealth <= 250) damageState = 'critical_damage';      // Last 2.5 hits
        else if (newHealth <= 500) damageState = 'heavy_damage';    // Hits 5-7.5
        else if (newHealth <= 750) damageState = 'light_damage';    // Hits 2.5-5

        const newTexture = `barrier${barrierIndex + 1}_${damageState}`;

        // Always create particles on every hit
        this.createDamageParticles(barrierSprite.x, barrierSprite.y, newHealth);
        const newTexturekey = themeManager.getCurrentAssetKey(newTexture);
        if (this.textures.exists(newTexturekey)) {
          // Use proper damage state texture
          barrierSprite.setTexture(newTexturekey);
          console.log(`Barrier ${barrierIndex + 1} damaged: ${damageState} (health: ${newHealth}) ${newTexturekey}`);
        } else {
          // Fallback: Apply visual damage effects to intact sprite
          this.applyVisualDamage(barrierSprite, newHealth);
          console.log(`Barrier ${barrierIndex + 1} damaged visually: ${damageState} (health: ${newHealth})`);
        }

        // Add wonky rotation for heavily damaged barriers
        if (newHealth <= 500) {
          this.createWonkyAnimation(barrierSprite, newHealth);
        }
      }
    } else {
      // Classic barrier blocks - just destroy immediately
      barrierSprite.destroy();
    }
  }

  applyVisualDamage(barrier: Phaser.Physics.Arcade.Sprite, health: number) {
    // Apply visual damage effects to simulate destruction
    const damagePercent = (1000 - health) / 1000; // 0 = no damage, 1 = nearly destroyed

    // 1. Darken the sprite progressively
    const tint = Phaser.Display.Color.GetColor(
      255 - (damagePercent * 100), // Red channel
      255 - (damagePercent * 100), // Green channel
      255 - (damagePercent * 100)  // Blue channel
    );
    barrier.setTint(tint);

    // 2. Slightly scale down to show "crumbling"
    const scale = 1 - (damagePercent * 0.1); // Scale from 1.0 to 0.9
    barrier.setScale(scale);

    // 3. Add slight rotation to show instability
    const rotation = (damagePercent - 0.5) * 0.1; // Small random rotation
    barrier.setRotation(rotation);

    // 4. Add transparency to show deterioration
    const alpha = 1 - (damagePercent * 0.3); // Alpha from 1.0 to 0.7
    barrier.setAlpha(alpha);

    // Note: Particles are created in main damage logic, not here to avoid duplicates
  }

  createWonkyAnimation(barrier: Phaser.Physics.Arcade.Sprite, health: number) {
    // Stop any existing tween on this barrier to avoid conflicts
    this.tweens.killTweensOf(barrier);

    const damageIntensity = (500 - health) / 500; // 0 = just damaged, 1 = nearly destroyed

    // Calculate wobble intensity based on damage
    const maxRotation = damageIntensity * 0.15; // Up to 0.15 radians (about 8.5 degrees)
    const wobbleSpeed = 1000 - (damageIntensity * 300); // Faster wobble = more damaged (700-1000ms)

    // Create a wobbling/unstable rotation animation
    this.tweens.add({
      targets: barrier,
      rotation: { from: -maxRotation, to: maxRotation },
      duration: wobbleSpeed,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1, // Infinite wobble
      onStart: () => {
        // Add some random vertical bobbing for extra instability
        this.tweens.add({
          targets: barrier,
          y: barrier.y + (Math.random() - 0.5) * 4, // Small random bounce
          duration: wobbleSpeed * 0.7,
          ease: 'Power1.easeInOut',
          yoyo: true,
          repeat: -1
        });
      }
    });

    // For critically damaged barriers (≤250 health), add extra shake
    if (health <= 250) {
      this.tweens.add({
        targets: barrier,
        x: barrier.x + (Math.random() - 0.5) * 3, // Small horizontal shake
        duration: 150,
        ease: 'Power2.easeOut',
        yoyo: true,
        repeat: 2 // Just a few shakes
      });
    }
  }

  addThemedBackground() {
    // Always start with dark background for classic theme
    // Background will be added during i360 cutscene if Brighton theme is triggered
    this.cameras.main.setBackgroundColor('#0a0a0a');
  }

  createWeaponCollectionParticles(weaponDrop: Phaser.Physics.Arcade.Sprite, weaponDef: WeaponDefinition) {
    const currentTheme = themeManager.getCurrentTheme();

    // Only create themed particles for Brighton theme
    if (currentTheme.name !== 'brighton') {
      return;
    }

    // Create particles based on weapon type
    let particleKey = 'particle3'; // Default to debris
    let particleCount = 6;

    // Check weapon name for fish & chips
    if (weaponDef?.name?.toLowerCase().includes('fish') ||
        weaponDef?.name?.toLowerCase().includes('chips')) {
      particleKey = 'particle2'; // Chips particles
      particleCount = 10;
    } else if (weaponDef?.name?.toLowerCase().includes('beer') ||
               weaponDef?.name?.toLowerCase().includes('craft')) {
      particleKey = 'particle3'; // Generic debris for beer
      particleCount = 8;
    }

    // Create particles if the texture exists
    if (this.textures.exists(particleKey)) {
      for (let i = 0; i < particleCount; i++) {
        const particle = this.add.sprite(
          weaponDrop.x + (Math.random() - 0.5) * 30,
          weaponDrop.y + (Math.random() - 0.5) * 30,
          particleKey
        );

        // Scale down particles
        if (particleKey === 'particle2') {
          particle.setScale(0.4); // Chips particles
        } else {
          particle.setScale(0.5); // Other particles
        }

        // Add physics and movement
        this.physics.add.existing(particle);
        const particleBody = particle.body as Phaser.Physics.Arcade.Body;

        particleBody.setVelocity(
          (Math.random() - 0.5) * 150,
          -Math.random() * 80 - 40
        );

        particleBody.setGravityY(250);

        // Fade out and destroy
        this.tweens.add({
          targets: particle,
          alpha: 0,
          duration: 800,
          onComplete: () => particle.destroy()
        });
      }
    }
  }

  createAlienParticles(alien: Phaser.Physics.Arcade.Sprite) {
    const currentTheme = themeManager.getCurrentTheme();

    // Only create themed particles for Brighton theme
    if (currentTheme.name !== 'brighton') {
      return;
    }

    // Determine alien type from texture key
    let particleKey = 'particle3'; // Default to debris
    let particleCount = 6;

    if (alien.texture.key.includes('alien1')) {
      // Seagulls -> feathers
      particleKey = 'particle1';
      particleCount = 8;
    } else if (alien.texture.key.includes('alien2')) {
      // Tourists -> debris (generic)
      particleKey = 'particle3';
      particleCount = 6;
    } else if (alien.texture.key.includes('alien3')) {
      // Traffic wardens -> debris (generic)
      particleKey = 'particle3';
      particleCount = 6;
    }

    // Create particles if the texture exists
    if (this.textures.exists(particleKey)) {
      for (let i = 0; i < particleCount; i++) {
        const particle = this.add.sprite(
          alien.x + (Math.random() - 0.5) * 40,
          alien.y + (Math.random() - 0.5) * 40,
          particleKey
        );

        // Scale down particles (especially feathers)
        if (particleKey === 'particle1') {
          particle.setScale(0.3); // Scale feathers way down
        } else {
          particle.setScale(0.5); // Scale other particles down
        }

        // Add physics and movement
        this.physics.add.existing(particle);
        const particleBody = particle.body as Phaser.Physics.Arcade.Body;

        particleBody.setVelocity(
          (Math.random() - 0.5) * 200,
          -Math.random() * 100 - 50
        );

        particleBody.setGravityY(300);

        // Fade out and destroy
        this.tweens.add({
          targets: particle,
          alpha: 0,
          duration: 1000,
          onComplete: () => particle.destroy()
        });
      }
    }
  }

  createDamageParticles(x: number, y: number, health: number) {
    // Create much more dramatic debris particles
    const particleCount = 8 + Math.floor((1000 - health) / 120); // Way more particles (8-16)

    for (let i = 0; i < particleCount; i++) {
      const currentTheme = themeManager.getCurrentTheme();
      let debris: Phaser.GameObjects.GameObject;

      // Try to use themed particles first, then fall back to generic rectangles
      if (currentTheme.name !== 'classic' && this.textures.exists('particle3')) {
        // Use themed particle sprite (scaled down from 40x40)
        debris = this.add.sprite(
          x + (Math.random() - 0.5) * 80,
          y + (Math.random() - 0.5) * 60,
          'particle3'
        );
        (debris as Phaser.GameObjects.Sprite).setScale(0.1 + Math.random() * 0.3); // Scale to 4-16px equivalent
      } else {
        // Create generic colored rectangles as fallback
        const debrisSize = Math.random() * 12 + 4; // Bigger pieces: 4-16px
        const colors = [0xcccccc, 0x999999, 0x666666, 0xaaaaaa, 0x777777]; // Various grays
        const debrisColor = Phaser.Utils.Array.GetRandom(colors);

        debris = this.add.rectangle(
          x + (Math.random() - 0.5) * 80, // Wider spawn area
          y + (Math.random() - 0.5) * 60,
          debrisSize,
          debrisSize,
          debrisColor
        );
      }

      // Much more dramatic movement
      const velocityX = (Math.random() - 0.5) * 200; // Faster horizontal movement
      const velocityY = -Math.random() * 100 - 50; // Always fly upward first
      const gravity = 150; // Add gravity effect
      
      // Animate debris with physics-like motion
      this.tweens.add({
        targets: debris,
        x: debris.x + velocityX,
        y: debris.y + velocityY + gravity, // Arc motion
        rotation: Math.random() * Math.PI * 4, // More rotation
        scaleX: 0.1,
        scaleY: 0.1,
        alpha: 0,
        duration: 1200 + Math.random() * 600, // Longer duration
        ease: 'Quad.easeOut',
        onComplete: () => debris.destroy()
      });
    }

    // Add a dramatic flash effect on impact
    const flash = this.add.circle(x, y, 30, 0xffffff, 0.8);
    this.tweens.add({
      targets: flash,
      radius: 60,
      alpha: 0,
      duration: 200,
      ease: 'Power2.easeOut',
      onComplete: () => flash.destroy()
    });

    // Add screen shake on heavy damage
    if (health <= 500) {
      this.cameras.main.shake(100, 0.005); // Duration, intensity
    }

    // Add explosion burst for final destruction
    if (health <= 250) {
      this.createExplosionBurst(x, y);
    }
  }

  createExplosionBurst(x: number, y: number) {
    // Create a big explosion effect for critical damage
    const burstCount = 15;
    const colors = [0xff4400, 0xff8800, 0xffcc00, 0xffffff]; // Fire colors

    for (let i = 0; i < burstCount; i++) {
      const angle = (i / burstCount) * Math.PI * 2; // Radial pattern
      const distance = 40 + Math.random() * 30;
      const color = Phaser.Utils.Array.GetRandom(colors);

      const spark = this.add.circle(x, y, Math.random() * 6 + 2, color);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.1,
        duration: 400 + Math.random() * 200,
        ease: 'Power2.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  createMassiveExplosion(x: number, y: number) {
    // Create the biggest explosion when a barrier is completely destroyed
    console.log('MASSIVE EXPLOSION!');

    // 1. Huge screen shake
    this.cameras.main.shake(500, 0.02); // Much longer and stronger shake

    // 2. Massive white flash
    const megaFlash = this.add.circle(x, y, 80, 0xffffff, 0.9);
    this.tweens.add({
      targets: megaFlash,
      radius: 200,
      alpha: 0,
      duration: 600,
      ease: 'Power3.easeOut',
      onComplete: () => megaFlash.destroy()
    });

    // 3. Multiple explosion rings
    const ringColors = [0xff2200, 0xff4400, 0xff6600, 0xff8800];
    ringColors.forEach((color, index) => {
      const ring = this.add.circle(x, y, 20, color, 0.7);

      this.tweens.add({
        targets: ring,
        radius: 120 + (index * 30),
        alpha: 0,
        duration: 800 + (index * 100),
        ease: 'Power2.easeOut',
        delay: index * 100,
        onComplete: () => ring.destroy()
      });
    });

    // 4. Massive debris shower
    const debrisCount = 30; // Way more debris than normal hits

    for (let i = 0; i < debrisCount; i++) {
      const debrisSize = Math.random() * 20 + 8; // Much bigger debris pieces
      const colors = [0xcccccc, 0x999999, 0x666666, 0xaaaaaa, 0x777777, 0x555555];
      const debrisColor = Phaser.Utils.Array.GetRandom(colors);

      const debris = this.add.rectangle(
        x + (Math.random() - 0.5) * 120, // Much wider spawn area
        y + (Math.random() - 0.5) * 80,
        debrisSize,
        debrisSize,
        debrisColor
      );

      // Explosive movement in all directions
      const angle = Math.random() * Math.PI * 2;
      const force = Math.random() * 300 + 150; // Much more explosive force
      const velocityX = Math.cos(angle) * force;
      const velocityY = Math.sin(angle) * force;

      this.tweens.add({
        targets: debris,
        x: debris.x + velocityX,
        y: debris.y + velocityY,
        rotation: Math.random() * Math.PI * 6, // More spinning
        scaleX: 0.1,
        scaleY: 0.1,
        alpha: 0,
        duration: 2000 + Math.random() * 1000, // Much longer duration
        ease: 'Quad.easeOut',
        onComplete: () => debris.destroy()
      });
    }

    // 5. Fire sparks radiating outward
    const sparkCount = 25;
    const fireColors = [0xff2200, 0xff4400, 0xff6600, 0xff8800, 0xffaa00, 0xffcc00];

    for (let i = 0; i < sparkCount; i++) {
      const angle = (i / sparkCount) * Math.PI * 2;
      const distance = 80 + Math.random() * 60;
      const color = Phaser.Utils.Array.GetRandom(fireColors);

      const spark = this.add.circle(x, y, Math.random() * 8 + 3, color);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.2,
        duration: 800 + Math.random() * 400,
        ease: 'Power2.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  handleAlienShooting() {
    // Don't shoot during time freeze
    if (this.timeFreezeActive) return;
    
    // Random chance for aliens to shoot (scales with wave difficulty)
    const shootingChance = GameMechanics.getAlienShootingChance(this.wave);
    if (Math.random() < shootingChance && this.invaders.children.size > 0) {
      // Pick a random invader from bottom row of each column
      const invaderArray = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
      const bottomInvaders = this.getBottomRowInvaders(invaderArray);
      
      if (bottomInvaders.length > 0) {
        const shooter = Phaser.Utils.Array.GetRandom(bottomInvaders);
        this.fireAlienBullet(shooter.x, shooter.y);
      }
    }
  }

  getBottomRowInvaders(invaders: Phaser.Physics.Arcade.Sprite[]): Phaser.Physics.Arcade.Sprite[] {
    // Group invaders by column (x position)
    const columns: { [key: number]: Phaser.Physics.Arcade.Sprite[] } = {};
    
    invaders.forEach(invader => {
      const col = Math.round(invader.x / 60); // Approximate column based on spacing
      if (!columns[col]) columns[col] = [];
      columns[col].push(invader);
    });
    
    // Get the bottom invader from each column
    const bottomInvaders: Phaser.Physics.Arcade.Sprite[] = [];
    Object.values(columns).forEach(columnInvaders => {
      const bottomInvader = columnInvaders.reduce((bottom, current) => 
        current.y > bottom.y ? current : bottom
      );
      bottomInvaders.push(bottomInvader);
    });
    
    return bottomInvaders;
  }

  fireAlienBullet(x: number, y: number) {
    // Play alien shooting sound
    try {
      getAudioManager().alienShoot();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    const bullet = this.physics.add.sprite(x, y + 10, 'alien_bullet');
    bullet.setScale(1);
    bullet.setDepth(10);
    this.alienBullets.add(bullet);
    bullet.setVelocityY(CONFIG.BULLET_SPEED * 0.6);
    bullet.body.setSize(8, 24);
  }

  playerHitByBullet(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const bulletSprite = bullet as Phaser.Physics.Arcade.Sprite;

    // Check if phase shield is active (intangible - bullets pass through)
    if (this.activeShield === 'phaseShield') {
      console.log('👻 Bullet passed through phase shield!');
      // Don't destroy bullet, don't damage player - bullet continues
      return;
    }
    
    // Check if reflect shield is active
    if (this.activeShield === 'reflectShield') {
      // Reflect the bullet back at aliens
      const currentVelX = bulletSprite.body?.velocity.x || 0;
      const currentVelY = bulletSprite.body?.velocity.y || 300;
      
      console.log('🔄 BEFORE reflection - Velocity:', currentVelX, currentVelY);
      console.log('🔄 BEFORE reflection - Position:', bulletSprite.x, bulletSprite.y);
      console.log('🔄 BEFORE reflection - Body exists:', !!bulletSprite.body);
      
      // Mark as reflected bullet
      bulletSprite.setData('isReflectedBullet', true);
      bulletSprite.setTint(0x88ff00); // Green tint for reflected bullet
      bulletSprite.setScale(1.5); // Make it bigger to see it clearly
      
      // Remove from alien bullets and add to player bullets
      this.alienBullets.remove(bulletSprite);
      this.bullets.add(bulletSprite);
      
      // Set velocity AFTER group transfer to ensure physics body is properly configured
      if (bulletSprite.body) {
        bulletSprite.body.velocity.set(currentVelX, -Math.abs(currentVelY));
        console.log('🔄 AFTER reflection - New velocity:', bulletSprite.body.velocity.x, bulletSprite.body.velocity.y);
      } else {
        console.error('🔄 ERROR: Bullet has no body after group transfer!');
      }
      
      console.log('🔄 Bullet reflected and transferred to player bullets group');
      return; // Don't damage player
    }
    
    // Check if energy shield is active (absorbs damage)
    if (this.activeShield === 'energyShield') {
      bulletSprite.destroy();
      console.log('🛡️ Bullet absorbed by energy shield!');
      
      // Show shield absorption effect
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 40, 0x00ff88, 0.6);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 1.5,
        scaleY: 1.5,
        alpha: 0,
        duration: 300,
        onComplete: () => shieldFlash.destroy()
      });
      
      return; // Don't damage player
    }
    
    bulletSprite.destroy();
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);

    // Play player hit sound
    try {
      getAudioManager().playerHit();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Flash lives indicator
    this.tweens.add({
      targets: this.livesText,
      scale: { from: 1, to: 1.5 },
      yoyo: true,
      duration: 150,
      repeat: 2,
      onStart: () => this.livesText.setTint(0xff0000),
      onComplete: () => this.livesText.clearTint()
    });
    // Screen flash
    this.cameras.main.flash(200, 255, 0, 0);
    // Create massive explosion at player position
    this.createMassivePlayerExplosion(this.player.x, this.player.y);
    // Brief invincibility/flash effect
    this.player.setTint(0xff0000);
    this.time.delayedCall(200, () => {
      this.player.clearTint();
    });
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  playerHit(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, _invader: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    // Check shields
    if (this.activeShield === 'phaseShield') {
      console.log('👻 Invader passed through phase shield!');
      return; // No damage
    }
    
    if (this.activeShield === 'energyShield') {
      console.log('🛡️ Invader collision absorbed by energy shield!');
      // Show shield absorption effect
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 50, 0x00ff88, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });
      return; // No damage
    }

    if (this.activeShield === 'reflectShield') {
      console.log('🔄 Invader collision absorbed by reflect shield!');
      // Show golden shield effect (can't reflect invaders, just block them)
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 50, 0x88ff00, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });
      return; // No damage
    }
    
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);

    // Play player hit sound
    try {
      getAudioManager().playerHit();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Create massive explosion at player position
    this.createMassivePlayerExplosion(this.player.x, this.player.y);

    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  nextWave() {
    this.waveTransitionInProgress = true;

    // Always increment wave number for continuous progression
    this.wave++;

    // Determine theme based on wave cycle (themes repeat every MAX_WAVES)
    const themeIndex = ((this.wave - 1) % CONFIG.MAX_WAVES) + 1; // 1-based theme cycling
    if (themeIndex === 1) {
      // Every 4th, 7th, 10th wave etc. goes back to classic theme
      themeManager.setTheme('classic');
      console.log(`🔄 Wave ${this.wave}: Theme cycling back to classic (theme cycle ${themeIndex})`);
    }

    this.waveText.setText(`Wave: ${this.wave}`);

    // Play wave complete sound
    try {
      getAudioManager().waveComplete();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Clear all projectiles to prevent carry-over kills
    this.clearAllProjectiles();
    
    // Chance for weapon drop on wave completion
    const dropRoll = Math.random();
    console.log(`🎁 Wave completion weapon drop roll: ${dropRoll.toFixed(3)} (need < ${WEAPON_DROP_SYSTEM.drops.spawnChance})`);
    if (dropRoll < WEAPON_DROP_SYSTEM.drops.spawnChance) {
      console.log('✅ Wave completion triggered weapon drop!');
      const dimensions = getGameDimensions();
      const dropX = Phaser.Math.Between(100, dimensions.width - 100);
      const dropY = Phaser.Math.Between(200, 400);
      this.triggerWeaponDrop(dropX, dropY);
    } else {
      console.log('❌ Wave completion - no weapon drop this time');
    }

    // Show themed cutscenes based on theme cycle position
    // (themeIndex already calculated above)

    // Show special i360 cutscene for theme cycle 2 (Brighton theme waves)
    if (themeIndex === 2) {
      // Check if we have Brighton theme available (regardless of current theme)
      const availableThemes = themeManager.getAvailableThemes();
      const brightonTheme = availableThemes.find(theme => theme.name === 'brighton');
      if (brightonTheme) {
        console.log(`🎬 Wave ${this.wave}: Showing Brighton cutscene (theme cycle ${themeIndex})`);
        this.showWave2AnnouncementThenCutscene();
        return;
      }
    }

    // Show Competitor Carnage theme for theme cycle 3
    if (themeIndex === 3) {
      // Check if we have Competitor theme available (regardless of current theme)
      const availableThemes = themeManager.getAvailableThemes();
      const competitorTheme = availableThemes.find(theme => theme.name === 'competitors');
      if (competitorTheme) {
        console.log(`🎬 Wave ${this.wave}: Showing Competitor Carnage cutscene (theme cycle ${themeIndex})`);
        this.showWave3AnnouncementThenCutscene();
        return;
      }
    }

    // Show wave transition cutscene
    this.showWaveCutscene();
  }

  clearAllProjectiles() {
    // Clear player bullets
    this.bullets.children.entries.forEach((bullet) => {
      bullet.destroy();
    });

    // Clear alien bullets
    this.alienBullets.children.entries.forEach((bullet) => {
      bullet.destroy();
    });

    // Clear UFO bombs
    this.ufoBombs.children.entries.forEach((bomb) => {
      bomb.destroy();
    });

    // Clear UFO lasers
    this.ufoLasers.children.entries.forEach((laser) => {
      laser.destroy();
    });

    // Clear weapon drops and supply planes to prevent carry-over between waves
    this.weaponDrops.children.entries.forEach((drop) => {
      // Clean up any associated parachutes
      const parachute = drop.getData('parachute');
      const parachuteTimer = drop.getData('parachuteTimer');
      if (parachute && parachute.active) {
        parachute.destroy();
      }
      if (parachuteTimer) {
        parachuteTimer.destroy();
      }
      drop.destroy();
    });

    this.supplyPlanes.children.entries.forEach((plane) => {
      plane.destroy();
    });

    this.parachutes.children.entries.forEach((parachute) => {
      parachute.destroy();
    });

    console.log('🧹 Cleared all projectiles and weapon drops for wave transition');
  }

  showWave2AnnouncementThenCutscene() {
    const dimensions = getGameDimensions();

    // Stop any current player movement
    this.player.setVelocityX(0);

    // Block firing during announcement
    this.cutsceneActive = true;

    // Wave 2 announcement text
    this.cutsceneWaveText = this.add.text(dimensions.width / 2, dimensions.height / 2, 'WAVE 2', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    this.cutsceneReadyText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 60, 'GET READY!', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Flash effect
    this.tweens.add({
      targets: [this.cutsceneWaveText, this.cutsceneReadyText],
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: 3
    });


    // Remove announcement and start i360 cutscene after 2 seconds
    this.time.delayedCall(2000, () => {
      if (this.cutsceneWaveText) {
        this.cutsceneWaveText.destroy();
        this.cutsceneWaveText = undefined;
      }
      if (this.cutsceneReadyText) {
        this.cutsceneReadyText.destroy();
        this.cutsceneReadyText = undefined;
      }

      // Now start the i360 cutscene
      this.showI360Cutscene();
    });
  }

  showWave3AnnouncementThenCutscene() {
    const dimensions = getGameDimensions();

    // Stop any current player movement
    this.player.setVelocityX(0);

    // Block firing during announcement
    this.cutsceneActive = true;

    this.showCompetitorCutscene();


  }

  showCompetitorCutscene() {
    const dimensions = getGameDimensions();

    // Clear any existing cutscene text first (fix for wave 3 get ready message sticking)
    if (this.cutsceneWaveText) {
      this.cutsceneWaveText.destroy();
      this.cutsceneWaveText = undefined;
    }
    if (this.cutsceneReadyText) {
      this.cutsceneReadyText.destroy();
      this.cutsceneReadyText = undefined;
    }

    // Start wave music after cutscene
    try {
      console.log('🎵 Playing wave music for wave', this.wave);
      getAudioManager().playWaveMusic(this.wave);
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Block firing during cutscene
    this.cutsceneActive = true;
    this.player.setVelocityX(0);

    console.log('🎬 Starting Competitor Carnage cutscene sequence - SWITCHING TO COMPETITORS THEME!');

    // Clear all existing UFOs and prevent new spawns during cutscene (same as Brighton)
    this.ufos.children.entries.forEach((ufo) => {
      ufo.destroy();
    });
    console.log('🛸 Cleared all existing UFOs for cutscene');

    // Clear all supply planes (same as Brighton)
    this.supplyPlanes.children.entries.forEach((plane) => {
      plane.destroy();
    });
    console.log('✈️ Cleared all supply planes for cutscene');

    // Clear all weapon drops (same as Brighton)
    this.weaponDrops.children.entries.forEach((drop) => {
      // Clean up any associated parachutes
      const parachute = drop.getData('parachute');
      const parachuteTimer = drop.getData('parachuteTimer');
      if (parachute) {
        parachute.destroy();
      }
      if (parachuteTimer) {
        parachuteTimer.destroy();
      }
      drop.destroy();
    });
    console.log('🎁 Cleared all weapon drops for cutscene');

    // Clear all parachutes (same as Brighton)
    this.parachutes.children.entries.forEach((parachute) => {
      parachute.destroy();
    });
    console.log('🪂 Cleared all parachutes for cutscene');

    // Hide existing barriers during cutscene (same as Brighton - don't destroy!)
    this.barriers.children.entries.forEach((barrier) => {
      const barrierSprite = barrier as Phaser.Physics.Arcade.Sprite;
      barrierSprite.setVisible(false);
    });

    // Clear existing invaders for cutscene
    this.invaders.children.entries.forEach((invader) => {
      invader.destroy();
    });
    console.log('👾 Cleared existing invaders for cutscene');

    // Switch to Competitor theme - assets already loaded at boot
    console.log('🎨 Switching to Competitor theme during cutscene');
    themeManager.setTheme('competitors');

    // Update existing player sprite to use competitor theme
    this.updatePlayerToCurrentTheme();

    // Step 1: Fade out existing background first
    this.fadeOutBackground(() => {
      // Step 2: Show cutscene text after background fades
     // this.showCompetitorCutsceneText(dimensions)
     
     // Wave 3 announcement text
    // Wave 2 announcement text
    this.cutsceneWaveText = this.add.text(dimensions.width / 2, dimensions.height / 2, 'WAVE 2', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(1000);

    this.cutsceneReadyText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 60, 'GET READY!', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(1000);

    this.cutsceneSubtitleText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 100, 'COMPETITOR CARNAGE!', {
      fontSize: '32px',
      color: '#ff8800',
      fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(1000);

    const subtitleText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 130, 'Defend the Creative Kingdom! defeat our competitors!', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(1000);

    // Flash effect
    this.tweens.add({
      targets: [this.cutsceneWaveText, this.cutsceneReadyText],
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: 3
    });

      // Remove announcement and start competitor cutscene after 2.5 seconds
      this.time.delayedCall(2500, () => {
        if (this.cutsceneWaveText) {
          this.cutsceneWaveText.destroy();
          this.cutsceneWaveText = undefined;
        }
        
        if (this.cutsceneReadyText) {
          this.cutsceneReadyText.destroy();
          this.cutsceneReadyText = undefined;
        }
        
        if (this.cutsceneSubtitleText) {
          this.cutsceneSubtitleText.destroy();
          this.cutsceneSubtitleText = undefined;
        }

        if (subtitleText) {
          subtitleText.destroy();
        }
  
        // Now start the competitor cutscene
        this.continueCompetitorCutsceneSequence(dimensions);
      });
    });

    // These steps will be called from the fade-out callback chain
  }

  updatePlayerToCurrentTheme() {
    console.log('👤 Updating player sprite to current theme');

    if (this.player) {
      const playerKey = themeManager.getCurrentAssetKey('player');
      this.player.setTexture(playerKey);
      console.log(`✅ Player texture updated to: ${playerKey}`);

      // Reconfigure physics body to match new sprite dimensions
      this.player.setDisplaySize(72 , 96);
      this.player.setOrigin(0.5, 0.5);
      this.player.body?.setSize(64, 48);
      this.player.setBounce(0);
      this.player.setDragX(800);
      console.log('✅ Player physics body reconfigured for new sprite');
    }
  }

  fadeOutBackground(callback: () => void) {
    console.log('🌅 Fading out existing background');

    // Create a black overlay that fades in (simulating background fade out)
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000); // Pure black for clean transition
    overlay.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
    overlay.setAlpha(0);
    overlay.setDepth(50); // Above background but below UI

    this.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 800, // Faster fade out
      ease: 'Power2.easeOut',
      onComplete: () => {
        // Set camera background to black and keep overlay during transition
        this.cameras.main.setBackgroundColor('#000000');

        // Store overlay reference for cleanup later
        if (!this.backgroundOverlay) {
          this.backgroundOverlay = overlay;
        }

        // Continue immediately without delay - overlay will be cleaned up when new background fades in
        callback();
      }
    });
  }

  createCompetitorBarriers(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🛡️ Creating competitor barriers (social platforms)');

    // Clear existing barriers
    this.barriers.clear(true, true);
    this.createBarriers(120, 120, 200)
  /*
    // Create Competitor barriers with materialization effect (same as Brighton)
    const barrierCount = 4;
    const barrierSpacing = dimensions.width / (barrierCount + 1);
    const barrierY = dimensions.height * 0.75;

    for (let i = 0; i < barrierCount; i++) {
      const x = barrierSpacing * (i + 1);
      const barrierKey = themeManager.getCurrentAssetKey(`barrier${i + 1}_intact`);
      const barrier = this.physics.add.sprite(x, barrierY, barrierKey);

      // Competitor barriers are 120x120px according to user
      barrier.setDisplaySize(120, 120);
      barrier.setOrigin(0.5, 0.5);
      barrier.body.setImmovable(true);
      barrier.body.setSize(112, 112);

      // Store barrier data
      barrier.setData('barrierIndex', i);
      barrier.setData('health', 1000);

      // Start invisible and fade in (materialization effect)
      barrier.setAlpha(0);
      this.tweens.add({
        targets: barrier,
        alpha: 1,
        duration: 800,
        delay: i * 200,
        ease: 'Power2.easeOut'
      });

      this.barriers.add(barrier);
    }
      */
  }

  fadeInCompetitorBackground(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🎨 Fading in competitor background');

    // Check if competitor background exists
    const backgroundKey = themeManager.getCurrentAssetKey('background');
    if (this.textures.exists(backgroundKey)) {
      // Add competitor background and fade it in
      const background = this.add.image(dimensions.width / 2, dimensions.height / 2, backgroundKey);
      background.setDisplaySize(dimensions.width, dimensions.height);
      background.setDepth(-1); // Behind everything else
      background.setAlpha(0);

      // Fade in the background
      this.tweens.add({
        targets: background,
        alpha: 1,
        duration: 1500,
        ease: 'Power2.easeOut',
        onComplete: () => {
          // Clean up background overlay after new background fades in
          if (this.backgroundOverlay) {
            this.backgroundOverlay.destroy();
            this.backgroundOverlay = undefined;
            console.log('🧹 Cleaned up background overlay after fade in');
          }
        }
      });

      console.log('✅ Competitor background faded in');
    } else {
      console.log('❌ Competitor background not found, keeping dark background');
      // Clean up overlay even if no background exists
      if (this.backgroundOverlay) {
        this.backgroundOverlay.destroy();
        this.backgroundOverlay = undefined;
        console.log('🧹 Cleaned up background overlay (no competitor background)');
      }
    }
  }

  createCompetitorInvadersCutscene(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('👾 Creating competitor invaders for cutscene');

    const formation = getInvaderFormation(dimensions);
    const startX = (dimensions.width - (formation.cols * formation.spacing)) / 2;
    const tempInvaders: Phaser.GameObjects.Sprite[] = [];

    for (let row = 0; row < formation.rows; row++) {
      for (let col = 0; col < formation.cols; col++) {
        const finalX = startX + (col * formation.spacing);
        let finalY = formation.startY;
        if (row === 0) {
          finalY += row * 41;
        } else if (row <= 2) {
          finalY += row * 46;
        } else {
          finalY += row * 45;
        }

        // Theme-aware competitor sprite selection
        let invaderType: string;
        let invaderAnimKey: string;
        if (row <= 1) {
          // Top 2 rows - Competitor type 2 (Hootsuite/Sprout)
          invaderAnimKey = themeManager.getCurrentAssetKey('alien2_anim');
          invaderType = themeManager.getCurrentAssetKey('alien2_frame01');
        } else if (row <= 4) {
          // Middle 3 rows - Competitor type 3 (Planoly)
          invaderAnimKey = themeManager.getCurrentAssetKey('alien3_anim');
          invaderType = themeManager.getCurrentAssetKey('alien3_frame01');
        } else {
          // Bottom rows - Competitor type 1 (Buffer/Later)
          invaderAnimKey = themeManager.getCurrentAssetKey('alien1_anim');
          invaderType = themeManager.getCurrentAssetKey('alien1_frame01');
        }

        const invader = this.add.sprite(finalX, -100, invaderType);
        if (this.anims.exists(invaderAnimKey)) {
          invader.play(invaderAnimKey);
        }
        tempInvaders.push(invader);

        // Drop down with bounce (same as Brighton)
        this.tweens.add({
          targets: invader,
          y: finalY,
          duration: 1000,
          delay: row * 200 + col * 50,
          ease: 'Bounce.easeOut'
        });
      }
    }

    // After all invaders are in place, finish cutscene (same timing as Brighton)
    this.time.delayedCall(3000, () => {
      console.log('🎬 Competitor cutscene complete, finishing');
      this.finishCompetitorCutsceneComplete(tempInvaders);
    });
  }

  finishCompetitorCutsceneComplete(tempInvaders: Phaser.GameObjects.Sprite[]) {
    console.log('✅ Competitor cutscene complete, transitioning to themed gameplay');

    // Destroy temporary sprites (same as Brighton)
    tempInvaders.forEach(invader => invader.destroy());

    // Create real game invaders for themed gameplay (same as Brighton)
    this.createInvaders();

    // Start wave music after cutscene completion (same as Brighton)
    try {
      console.log(`🎵 Starting wave ${this.wave} music after cutscene completion`);
      getAudioManager().playWaveMusic(this.wave);
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // End cutscene state (same as Brighton)
    this.cutsceneActive = false;
    this.waveTransitionInProgress = false;

    console.log(`🎮 Wave ${this.wave} Competitor Carnage gameplay started!`);
  }
/*
  showCompetitorCutsceneText(dimensions: ReturnType<typeof getGameDimensions>) {
    // Show "The Social Media Wars" subtitle
    const titleText = this.add.text(dimensions.width / 2, dimensions.height / 2 - 100, 'THE SOCIAL MEDIA WARS', {
      fontSize: '36px',
      color: '#ff4400',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    const descriptionText = this.add.text(dimensions.width / 2, dimensions.height / 2 - 50, 'Competitor logos invade!', {
      fontSize: '24px',
      color: '#ff8800',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    const readyText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 50, 'Inkie Robot, engage!', {
      fontSize: '28px',
      color: '#00ff88',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Flash effect for dramatic impact
    this.tweens.add({
      targets: [titleText, descriptionText, readyText],
      alpha: 0.2,
      duration: 400,
      yoyo: true,
      repeat: 2
    });

    // After text flashing, continue with the cutscene sequence
    this.time.delayedCall(2500, () => {
      // Clean up cutscene text
      if (titleText) titleText.destroy();
      if (descriptionText) descriptionText.destroy();
      if (readyText) readyText.destroy();

      // Continue the cutscene sequence
      this.continueCompetitorCutsceneSequence(dimensions);
    });
  }
*/
  continueCompetitorCutsceneSequence(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🎬 Continuing competitor cutscene sequence');

    // Step 3: Create barriers with competitor theme
    this.createCompetitorBarriers(dimensions);

    // Step 4: Fade in competitor background after barriers appear
    this.time.delayedCall(10, () => {
      console.log('🌆 Fading in competitor background');
      this.fadeInCompetitorBackground(dimensions);
    });

    // Step 5: Create competitor invaders dropping in after background fades
    this.time.delayedCall(2000, () => {
      this.createCompetitorInvadersCutscene(dimensions);
    });
  }

  clearAllSprites() {
    console.log('🧹 Clearing all existing sprites from scene');

    // Destroy all invaders
    this.invaders.clear(true, true);

    // Destroy all UFOs
    this.ufos.clear(true, true);

    // Destroy all barriers
    this.barriers.clear(true, true);

    // Destroy all weapon drops and delivery systems
    this.weaponDrops.clear(true, true);
    this.supplyPlanes.clear(true, true);
    this.parachutes.clear(true, true);
    this.meteors.clear(true, true);
    this.meteorTrails.clear(true, true);

    // Destroy all bullets and explosions
    this.bullets.clear(true, true);
    this.alienBullets.clear(true, true);
    this.explosions.clear(true, true);
    this.ufoBombs.clear(true, true);
    this.ufoLasers.clear(true, true);
    this.shockwaves.clear(true, true);

    // Destroy player (will be recreated)
    if (this.player) {
      this.player.destroy();
    }

    console.log('✅ All sprites cleared from scene');
  }

  loadNewThemeAssetsWithCallback(themeName: string, callback: () => void) {
    console.log(`📥 Loading ${themeName} theme assets with callback`);

    // Get runtime assets from the theme manager
    const assetsToLoad = themeManager.getRuntimeAssets();

    let loadCount = 0;
    const totalAssets = assetsToLoad.length;

    assetsToLoad.forEach(asset => {
      const fullPath = themeManager.getAssetPath(asset.filename);

      // Remove old texture if it exists
      if (this.textures.exists(asset.key)) {
        this.textures.remove(asset.key);
      }

      // Load the new theme version directly with the correct key
      this.load.image(asset.key, fullPath);
      console.log(`📥 Loading ${themeName} asset: ${asset.key} from ${fullPath}`);
    });

    // Handle individual file loading
    this.load.on('filecomplete', (key: string) => {
      loadCount++;
      console.log(`✅ Loaded ${loadCount}/${totalAssets}: ${key}`);
    });

    // Handle the loading completion
    this.load.once('complete', () => {
      console.log(`✅ ${themeName} assets loaded successfully!`);

      // Recreate animations with the new textures
      this.createThemeAnimationsAtRuntime();

      console.log(`🎭 ${themeName} theme assets are ready for sprite creation!`);

      // Call the callback when everything is ready
      callback();
    });

    this.load.once('loaderror', (file: any) => {
      console.warn(`❌ Failed to load ${themeName} asset ${file.key}: ${file.src}`);
      // Still call callback to prevent hanging
      callback();
    });

    // Start the loading process
    this.load.start();
  }

  loadNewThemeAssets(themeName: string) {
    this.loadNewThemeAssetsWithCallback(themeName, () => {
      // Default: do nothing when complete
    });
  }

  createThemeAnimationsAtRuntime() {
    console.log('🎬 Creating theme alien animations');

    // Remove existing animations first
    const animsToRecreate = ['alien1_anim', 'alien2_anim', 'alien3_anim'];
    animsToRecreate.forEach(animKey => {
      if (this.anims.exists(animKey)) {
        this.anims.remove(animKey);
        console.log(`🗑️ Removed existing animation: ${animKey}`);
      }
    });

    // Recreate animations with new theme sprites
    if (this.textures.exists('alien1_frame01')) {
      this.anims.create({
        key: 'alien1_anim',
        frames: [
          { key: 'alien1_frame01' },
          { key: 'alien1_frame02' },
          { key: 'alien1_frame03' }
        ],
        frameRate: 4, // Animation speed for type 1 aliens
        repeat: -1
      });
      console.log('✅ Created alien1_anim for new theme');
    }

    if (this.textures.exists('alien2_frame01')) {
      this.anims.create({
        key: 'alien2_anim',
        frames: [
          { key: 'alien2_frame01' },
          { key: 'alien2_frame02' },
          { key: 'alien2_frame03' }
        ],
        frameRate: 2, // Slower animation for type 2 aliens
        repeat: -1
      });
      console.log('✅ Created alien2_anim for new theme');
    }

    if (this.textures.exists('alien3_frame01')) {
      this.anims.create({
        key: 'alien3_anim',
        frames: [
          { key: 'alien3_frame01' },
          { key: 'alien3_frame02' },
          { key: 'alien3_frame03' }
        ],
        frameRate: 3, // Animation speed for type 3 aliens
        repeat: -1
      });
      console.log('✅ Created alien3_anim for new theme');
    }
  }

  createPlayerForNewWave() {
    const dimensions = getGameDimensions();
    const { x: playerX, y: playerY } = getPlayerPosition(dimensions);

    console.log('👤 Creating player for new wave with current theme');

    // Create player with current theme
    this.player = this.physics.add.sprite(playerX, playerY, 'player');
    this.player.setDisplaySize(48, 36);
    this.player.setCollideWorldBounds(true);
    this.player.setOrigin(0.5, 0.5);

    // Set player physics properties
    this.player.body?.setSize(40, 32);
    this.player.setBounce(0);
    this.player.setDragX(800);
  }

  createBarriersForNewWave() {
    console.log('🛡️ Creating barriers for new wave with current theme');

    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierSpacing = dimensions.width / (barrierCount + 1);
    const barrierY = dimensions.height * 0.75;

    for (let i = 0; i < barrierCount; i++) {
      const x = barrierSpacing * (i + 1);
      const barrier = this.physics.add.sprite(x, barrierY, `barrier${i + 1}_intact`);

      barrier.setDisplaySize(80, 60);
      barrier.setOrigin(0.5, 0.5);
      barrier.body.setImmovable(true);
      barrier.body.setSize(72, 54);

      // Store barrier data
      barrier.setData('barrierIndex', i);
      barrier.setData('health', 1000);

      this.barriers.add(barrier);
    }
  }

  setupCollisionsAfterRecreation() {
    console.log('🔧 Re-establishing collision detection after sprite recreation');

    // Note: Group-based collisions don't need to be re-established because they're already set up
    // But player-specific collisions need to be re-established since this.player is a new object
    // The existing collisions with groups (this.invaders, this.barriers, etc.) should still work
    // because the groups themselves weren't destroyed, only cleared and repopulated

    // The main issue is that this.player is now a new sprite object, so we need to make sure
    // it has proper physics body setup
    if (this.player && this.player.body) {
      this.player.setCollideWorldBounds(true);
      this.player.body.setSize(40, 32);
      this.player.setBounce(0);
      this.player.setDragX(800);
      console.log('✅ Player collision properties re-established');
    }

    console.log('✅ Collision detection re-established');
  }

  disableAllSprites() {
    console.log('🛑 Disabling all sprites and render cycles during texture swap');

    // Disable player - both visibility and active state
    if (this.player) {
      this.player.setVisible(false);
      this.player.setActive(false);
    }

    // Disable all invaders and stop animations
    this.invaders.children.entries.forEach((invader: any) => {
      invader.setVisible(false);
      invader.setActive(false);
      if (invader.anims && invader.anims.isPlaying) {
        invader.anims.stop();
      }
    });

    // Disable all UFOs
    this.ufos.children.entries.forEach((ufo: any) => {
      ufo.setVisible(false);
      ufo.setActive(false);
      if (ufo.anims && ufo.anims.isPlaying) {
        ufo.anims.stop();
      }
    });

    // Disable all barriers
    this.barriers.children.entries.forEach((barrier: any) => {
      barrier.setVisible(false);
      barrier.setActive(false);
    });

    // Disable all weapon drops
    this.weaponDrops.children.entries.forEach((drop: any) => {
      drop.setVisible(false);
      drop.setActive(false);
    });

    // Disable bullets and other sprites
    this.bullets.children.entries.forEach((bullet: any) => {
      bullet.setVisible(false);
      bullet.setActive(false);
    });

    this.alienBullets.children.entries.forEach((bullet: any) => {
      bullet.setVisible(false);
      bullet.setActive(false);
    });

    // Disable explosions
    this.explosions.children.entries.forEach((explosion: any) => {
      explosion.setVisible(false);
      explosion.setActive(false);
    });
  }

  enableAllSprites() {
    console.log('✅ Re-enabling all sprites after texture swap');

    // Re-enable player
    if (this.player) {
      this.player.setVisible(true);
      this.player.setActive(true);
    }

    // Re-enable all invaders and restart animations
    this.invaders.children.entries.forEach((invader: any) => {
      invader.setVisible(true);
      invader.setActive(true);

      // Restart animation based on alien type
      if (invader.getData && invader.getData('type')) {
        const alienType = invader.getData('type');
        const animKey = `alien${alienType}_anim`;
        if (this.anims.exists(animKey)) {
          invader.anims.play(animKey);
        }
      }
    });

    // Re-enable all UFOs
    this.ufos.children.entries.forEach((ufo: any) => {
      ufo.setVisible(true);
      ufo.setActive(true);
      // UFO animations will be handled by their update logic
    });

    // Re-enable all barriers
    this.barriers.children.entries.forEach((barrier: any) => {
      barrier.setVisible(true);
      barrier.setActive(true);
    });

    // Re-enable all weapon drops
    this.weaponDrops.children.entries.forEach((drop: any) => {
      drop.setVisible(true);
      drop.setActive(true);
    });

    // Re-enable bullets and other sprites
    this.bullets.children.entries.forEach((bullet: any) => {
      bullet.setVisible(true);
      bullet.setActive(true);
    });

    this.alienBullets.children.entries.forEach((bullet: any) => {
      bullet.setVisible(true);
      bullet.setActive(true);
    });

    // Re-enable explosions
    this.explosions.children.entries.forEach((explosion: any) => {
      explosion.setVisible(true);
      explosion.setActive(true);
    });
  }

  showI360Cutscene() {
    const dimensions = getGameDimensions();
      // Start wave music after cutscene
      try {
        console.log('🎵 Playing wave music for wave', this.wave);
        getAudioManager().playWaveMusic(this.wave);
      } catch (e) {
        // Audio manager not ready yet - ignore
      }

    // Block firing during cutscene
    this.cutsceneActive = true;
    this.player.setVelocityX(0);

    console.log('🎬 Starting 7-step i360 cutscene sequence - SWITCHING TO BRIGHTON THEME!');

    // Clear all existing UFOs and prevent new spawns during cutscene
    this.ufos.children.entries.forEach((ufo) => {
      ufo.destroy();
    });
    console.log('🛸 Cleared all existing UFOs for cutscene');

    // Clear all supply planes
    this.supplyPlanes.children.entries.forEach((plane) => {
      plane.destroy();
    });
    console.log('✈️ Cleared all supply planes for cutscene');

    // Clear all weapon drops
    this.weaponDrops.children.entries.forEach((drop) => {
      // Clean up any associated parachutes
      const parachute = drop.getData('parachute');
      const parachuteTimer = drop.getData('parachuteTimer');
      if (parachute && parachute.active) {
        parachute.destroy();
      }
      if (parachuteTimer) {
        parachuteTimer.destroy();
      }
      drop.destroy();
    });
    console.log('🎁 Cleared all weapon drops for cutscene');

    // Clear all parachutes (in case any are orphaned)
    this.parachutes.children.entries.forEach((parachute) => {
      parachute.destroy();
    });
    console.log('🪂 Cleared all parachutes for cutscene');

    // Hide existing barriers during cutscene
    this.barriers.children.entries.forEach((barrier) => {
      const barrierSprite = barrier as Phaser.Physics.Arcade.Sprite;
      barrierSprite.setVisible(false);
    });

    // Runtime theme switch to Brighton
    themeManager.setTheme('brighton');
    console.log('🎨 Switched to Brighton theme during cutscene');

    // Step 1: i360 Spike Rises (6 seconds)
    this.step1_SpikeRises(dimensions);
  }

  step1_SpikeRises(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🏗️ Step 1: i360 spike rising from bottom');

    // Create i360 spike sprite (starts completely below screen)
    let spikeSprite: Phaser.GameObjects.Sprite;
    const spikeStartY = dimensions.height + 800; // Start much lower off-screen

    if (this.textures.exists('i360_spike')) {
      spikeSprite = this.add.sprite(dimensions.width / 2, spikeStartY, 'i360_spike');
    } else {
      // Fallback to placeholder rectangle with 3D effect (same as Boot.ts)
      const spikeGraphics = this.add.graphics();
      const spikeHeight = 1200; // Longer spike to match Boot.ts

      // Main spike with 3D metallic effect
      spikeGraphics.fillStyle(0xaaaaaa);
      spikeGraphics.fillRect(-16, 0, 32, spikeHeight);

      // Left edge (darker for depth)
      spikeGraphics.fillStyle(0x666666);
      spikeGraphics.fillRect(-16, 0, 4, spikeHeight);

      // Right edge (lighter for highlight)
      spikeGraphics.fillStyle(0xcccccc);
      spikeGraphics.fillRect(12, 0, 4, spikeHeight);

      // Center highlight strip
      spikeGraphics.fillStyle(0xdddddd);
      spikeGraphics.fillRect(-2, 0, 4, spikeHeight);

      spikeGraphics.x = dimensions.width / 2;
      spikeGraphics.y = spikeStartY;
      spikeSprite = spikeGraphics as any;
    }

    // Create UFO attached to the spike (positioned on the pole, not floating above)
    const ufoOffsetFromSpikeBase = 180; // UFO sits higher up on the pole
    // Use frame 2 (straight on view) while attached to pole
    const currentTheme = themeManager.getCurrentTheme();
    const cutsceneUfoTexture = currentTheme.name === 'classic' ? 'ufo' : themeManager.getCurrentAssetKey('ufo_frame02');
    const ufoSprite = this.add.sprite(dimensions.width / 2, spikeStartY - ufoOffsetFromSpikeBase, cutsceneUfoTexture);
    ufoSprite.setDepth(100);

    // Store references for later steps
    this.add.existing({ spikeSprite, ufoSprite } as any);

    // Rise slowly - 6 seconds, pure vertical (go higher to compensate for lower start)
    const riseDistance = dimensions.height * 0.65 + 400; // Original distance + compensation for lower start


    this.tweens.add({
      targets: [spikeSprite, ufoSprite],
      y: `-=${riseDistance}`,
      duration: 6000,
      ease: 'Power1.easeOut',
      onComplete: () => {
        console.log('🐦 Step 1.5: Seagull lands on i360 before UFO detaches');
        this.step6_BackgroundFadeIn(dimensions, []);
        this.step1_5_SeagullLands(spikeSprite, ufoSprite, dimensions);
      }
    });

    // Gentle camera shake during rise
    this.cameras.main.shake(4000, 0.003);
  }

  step1_5_SeagullLands(spikeSprite: Phaser.GameObjects.Sprite, ufoSprite: Phaser.GameObjects.Sprite, dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🐦 Step 1.5: Seagull flies in and lands on i360');

    const seagullType = themeManager.getCurrentAssetKey('alien1_frame01');
    const seagullAnimKey = themeManager.getCurrentAssetKey('alien1_anim');
    // Pause for dramatic effect
    this.time.delayedCall(500, () => {
      // Create seagull flying in from the left
      let seagullSprite: Phaser.GameObjects.Sprite;
      if (this.textures.exists(seagullType)) {
        seagullSprite = this.add.sprite(-100, spikeSprite.y - 100, 'alien1_frame01');
        // Start with animation while flying
        if (this.anims.exists(seagullAnimKey)) {
          seagullSprite.play(seagullAnimKey);
        }
      } else {
        // Fallback to classic sprite
        seagullSprite = this.add.sprite(-100, spikeSprite.y - 100, 'invader_green_1');
      }

      seagullSprite.setDepth(150);

      // Seagull flies to the top of the spike
      this.tweens.add({
        targets: seagullSprite,
        x: spikeSprite.x + 20, // Slightly offset from center
        y: spikeSprite.y - 210, // Land higher up on spike, above UFO
        duration: 1000,
        ease: 'Power2.easeOut',
        onComplete: () => {
          console.log('🐦 Seagull landed on i360, switching to static frame');

          const seagull2Type = themeManager.getCurrentAssetKey('alien1_frame02');
          const seagull2AnimKey = themeManager.getCurrentAssetKey('alien2_anim');

          // Switch to frame 2 (static, straight-on view) when landed
          if (this.textures.exists(seagull2Type)) {
            seagullSprite.setTexture(seagull2Type);
            seagullSprite.stop(); // Stop animation
          }

          // Brief pause while seagull sits on spike
          this.time.delayedCall(800, () => {
            console.log('🚁 Step 2: UFO detaching - seagull flies away');

            // Seagull flies away as UFO detaches
            if (this.anims.exists(seagullAnimKey)) {
              seagullSprite.play(seagullAnimKey); // Resume animation
            }

            this.tweens.add({
              targets: seagullSprite,
              x: dimensions.width + 100,
              y: spikeSprite.y - 150,
              duration: 1200,
              ease: 'Power2.easeIn',
              onComplete: () => seagullSprite.destroy()
            });

            // Start UFO detachment simultaneously
            this.step2_UFODetachment(spikeSprite, ufoSprite, dimensions);
          });
        }
      });
    });
  }

  step2_UFODetachment(spikeSprite: Phaser.GameObjects.Sprite, ufoSprite: Phaser.GameObjects.Sprite, dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('✈️ Step 2: UFO detaching and positioning for attack');

    // Switch UFO to animation and detach
    if (this.anims.exists('ufo_anim')) {
      ufoSprite.play('ufo_anim');
      console.log('🛸 Started UFO animation');
    }

    // PHASE 1: UFO travels straight up the pole, slow then fast
    console.log('🚀 UFO takeoff: traveling straight up the pole');

    // Add dramatic screen shake and UFO shake as takeoff begins
    console.log('📳 Starting takeoff screen shake and UFO vibration');
    this.cameras.main.shake(2000, 0.015); // Screen shake during takeoff

    // UFO shake/vibration before takeoff (engine powering up)
    this.tweens.add({
      targets: ufoSprite,
      x: ufoSprite.x + 3,
      duration: 50,
      yoyo: true,
      repeat: 20, // Shake for 1 second total
      ease: 'Power2.easeInOut'
    });

    const poleTopY = 50; // High above the screen
      // Play explosion sound when UFO detaches dramatically
      try {
        getAudioManager().ufoDestroy(); // Use explosion sound
      } catch (e) {
        console.warn('AudioManager not available for UFO detach sound');
      }
    // Delay the actual takeoff slightly to let the shake build up
    this.time.delayedCall(1000, () => {
      this.tweens.add({
        targets: ufoSprite,
        y: poleTopY,
        duration: 2000,
        ease: 'Power3.easeIn', // Start slow, speed up dramatically
        onComplete: () => {
          console.log('💥 UFO popped off the top! Now retracting pole and flying around...');



          // NOW retract the pole after UFO is clear
          console.log('🏗️ Retracting i360 spike after UFO departure');
          this.tweens.add({
            targets: spikeSprite,
            y: dimensions.height + 800, // Go much further down (was +400)
            duration: 4000, // Slower retraction
            ease: 'Power2.easeIn',
            onComplete: () => spikeSprite.destroy()
          });

        // PHASE 2: UFO flies in a looping pattern around the screen
        console.log('🔄 UFO flying in loops around the screen');

        /*// Start looping dundun sound for UFO flying sequence
        let dundunSound: Phaser.Sound.BaseSound | null = null;
        try {
          if (this.sound.get('dundun')) {
            dundunSound = this.sound.add('dundun', {
              volume: getAudioManager().getConfig().sfxVolume * 0.6,
              loop: true
            });
            dundunSound.play();
            console.log('🎵 Started looping dundun sound for UFO flying');
          }
        } catch (e) {
          console.warn('Could not start dundun sound:', e);
        }*/ 


        // Define the looping path points around the screen perimeter
        const loopPath = [
          { x: dimensions.width * 0.8, y: 100 },     // Top right
          { x: dimensions.width - 50, y: dimensions.height * 0.3 }, // Right side
          { x: dimensions.width * 0.8, y: dimensions.height * 0.6 }, // Bottom right
          { x: dimensions.width * 0.5, y: dimensions.height * 0.7 }, // Bottom center
          { x: dimensions.width * 0.2, y: dimensions.height * 0.6 }, // Bottom left
          { x: 50, y: dimensions.height * 0.3 },     // Left side
          { x: dimensions.width * 0.2, y: 100 },     // Top left
          { x: dimensions.width * 0.5, y: 80 }       // Top center
        ];

        // Create a chain of tweens for the looping motion
        let currentTween = 0;


        this.cutsceneReadyText = this.add.text(dimensions.width / 2, 180, 'It\'s a UFO!!!', {
          fontSize: '24px',
          color: '#00ff00',
          fontFamily: 'monospace'
        }).setOrigin(0.5).setDepth(1000);
    
        this.time.delayedCall(2500, () => {
          if (this.cutsceneReadyText) {
            this.cutsceneReadyText.destroy();
            this.cutsceneReadyText = undefined;
          }
        });
    
        const createNextTween = () => {
          if (currentTween < loopPath.length) {
            const targetPoint = loopPath[currentTween];

            this.tweens.add({
              targets: ufoSprite,
              x: targetPoint.x,
              y: targetPoint.y,
              duration: 800,
              ease: 'Power2.easeInOut',
              onComplete: () => {
                currentTween++;
                if (currentTween < loopPath.length) {
                  createNextTween();
                } else {
                  // Complete the loop and move to attack position
                  console.log('🎯 UFO moving to final attack position');
                  this.tweens.add({
                    targets: ufoSprite,
                    x: dimensions.width * 0.8,
                    y: 100,
                    duration: 1000,
                    ease: 'Power2.easeInOut',
                    onComplete: () => {
                      console.log('🔫 Step 3: UFO shooting lasers at player');
                      this.step3_UFOLaserAttack(ufoSprite, dimensions);
                    }
                  });
                }
              }
            });
          }
        };

        // Start the looping sequence
        createNextTween();
        }
      });
    });
  }

  step3_UFOLaserAttack(ufoSprite: Phaser.GameObjects.Sprite, dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('⚡ Step 3: UFO shooting lasers at player');

    // Create laser effects shooting at player position
    const playerX = this.player.x;
    const playerY = this.player.y;

    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 500, () => {
        // Play alien shoot sound for cutscene laser
        try {
          getAudioManager().alienShoot();
          console.log(`🔊 Playing alien_shoot sound for cutscene laser ${i + 1}`);
        } catch (e) {
          console.warn('Could not play alien_shoot sound:', e);
        }

        const hitX = playerX + (Math.random() - 0.5) * 100;
        const hitY = playerY;

        // Create thinner laser beam
        const laser = this.add.graphics();
        laser.lineStyle(2, 0xff0000, 0.8); // Thinner (2px) and slightly transparent
        laser.beginPath();
        laser.moveTo(ufoSprite.x, ufoSprite.y);
        laser.lineTo(hitX, hitY);
        laser.strokePath();
        laser.setDepth(200);

        // Create sparks at impact point
        this.createLaserSparks(hitX, hitY);

        // Flash effect
        this.cameras.main.flash(200, 255, 100, 100);

        // Remove laser after short time
        this.time.delayedCall(300, () => laser.destroy());
      });
    }

    // After laser attacks, UFO moves offscreen and seagulls arrive
    this.time.delayedCall(2000, () => {
      console.log('🛸 UFO moving offscreen after attack');

      // Stop dundun sound when UFO sequence ends
      /*if (dundunSound && dundunSound.isPlaying) {
        dundunSound.stop();
        console.log('🔇 Stopped dundun sound - UFO sequence ending');
      }*/

      this.tweens.add({
        targets: ufoSprite,
        x: dimensions.width + 200, // Move right offscreen
        y: 50,
        duration: 1500,
        ease: 'Power2.easeIn',
        onComplete: () => {
          ufoSprite.destroy();
          console.log('🐦 Step 4: Seagulls sweeping into formation');
          this.step4_SeagullFormations(dimensions);
        }
      });
    });
  }

  createLaserSparks(x: number, y: number) {
    // Create multiple spark particles at laser impact point
    for (let i = 0; i < 6; i++) {
      const spark = this.add.graphics();
      spark.fillStyle(0xffff00); // Yellow sparks
      spark.fillCircle(0, 0, 2);
      spark.x = x + (Math.random() - 0.5) * 20;
      spark.y = y + (Math.random() - 0.5) * 20;
      spark.setDepth(250);

      // Animate sparks flying away
      this.tweens.add({
        targets: spark,
        x: spark.x + (Math.random() - 0.5) * 60,
        y: spark.y + (Math.random() - 0.5) * 60,
        alpha: 0,
        duration: 400,
        ease: 'Power2.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  step4_SeagullFormations(dimensions: ReturnType<typeof getGameDimensions>) {
    console.log('🌊 Step 4: Seagulls sweeping in from both sides');

    // Use the existing seagull formation code but don't destroy sprites
    const formation = getInvaderFormation(dimensions);
    const tempSeagulls: Phaser.GameObjects.Sprite[] = [];

    // Create seagulls for bottom 5 rows (rows 5-9)
    for (let row = 5; row < 10; row++) {
      for (let col = 0; col < formation.cols; col++) {
        const finalX = (dimensions.width - (formation.cols * formation.spacing)) / 2 + (col * formation.spacing);
        const finalY = formation.startY + (row * 41);

        // Start from alternating sides
        const startX = col % 2 === 0 ? -100 : dimensions.width + 100;
        const startY = finalY - 200;

        // Choose theme-aware sprite (seagulls are alien1 type in Brighton theme)
        let spriteKey = themeManager.getCurrentAssetKey('alien1_frame01');
        let spriteAnimKey = themeManager.getCurrentAssetKey('alien1_anim');
        // Fallback to classic if themed asset doesn't exist
        if (!this.textures.exists(spriteKey)) {
          if (this.textures.exists('invader_green_1')) {
            spriteKey = 'invader_green_1';
            spriteAnimKey = 'invader_green_anim';
          } else {
            spriteKey = 'alien1_1'; // Ultimate fallback
            spriteAnimKey = 'invader_green_anim';
          }
        }

        const seagull = this.add.sprite(startX, startY, spriteKey);
        if (this.anims.exists(spriteAnimKey)) {
          seagull.play(spriteAnimKey);
        }
        tempSeagulls.push(seagull);

        // Sweep to final position
        this.tweens.add({
          targets: seagull,
          x: finalX,
          y: finalY,
          duration: 1500,
          delay: col * 100,
          ease: 'Power2.easeOut'
        });
      }
    }

    // After seagulls are in position, show barriers
    this.time.delayedCall(2000, () => {
      console.log('🛡️ Step 5: Brighton barriers appearing');
      this.step5_BarriersAppear(dimensions, tempSeagulls);
    });
  }

  step5_BarriersAppear(dimensions: ReturnType<typeof getGameDimensions>, seagulls: Phaser.GameObjects.Sprite[]) {
    console.log('🏰 Step 5: Brighton landmark barriers materializing');

    // Clear existing barriers
    this.barriers.clear(true, true);

    // Create Brighton barriers with materialization effect
    const barrierCount = 4;
    const barrierWidth = 120;
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 190;

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing)) + barrierWidth / 2; // Center the barrier sprite
      const barrierKey = themeManager.getCurrentAssetKey(`barrier${i + 1}_intact`);
      const barrierAnimKey = themeManager.getCurrentAssetKey('barrier_anim');

      let barrier: Phaser.Physics.Arcade.Sprite;

      if (this.textures.exists(barrierKey)) {
        barrier = this.physics.add.sprite(barrierX, barrierY, barrierKey);
        if (this.anims.exists(barrierAnimKey)) {
          barrier.play(barrierAnimKey);
        }
      } else {
        // Fallback to classic barrier blocks
        barrier = this.physics.add.sprite(barrierX, barrierY, 'barrier_block');
        barrier.setScale(15, 10); // Make it barrier-sized
      }

      barrier.setData('health', 1000);
      barrier.setData('barrierIndex', i);
      barrier.body!.immovable = true;
      this.barriers.add(barrier);

      // Materialization effect - start invisible and fade in
      barrier.setAlpha(0);
      this.tweens.add({
        targets: barrier,
        alpha: 1,
        duration: 800,
        delay: i * 200,
        ease: 'Power2.easeOut'
      });
    }

    // After barriers appear, fade in background
    this.time.delayedCall(1500, () => {
      console.log('🌅 Step 6: Brighton background fading in');
     //this.step6_BackgroundFadeIn(dimensions, seagulls);
      this.step7_AliensDropIn(dimensions, seagulls);
    });
  }

  step6_BackgroundFadeIn(dimensions: ReturnType<typeof getGameDimensions>, seagulls: Phaser.GameObjects.Sprite[]) {
    console.log('🎨 Step 6: Brighton background fading in');

    // Add themed background if it exists
    const backgroundKey = themeManager.getCurrentAssetKey('background');
    if (this.textures.exists(backgroundKey)) {
      const background = this.add.image(dimensions.width / 2, dimensions.height / 2, backgroundKey);
      const scaleX = dimensions.width / background.width;
      const scaleY = dimensions.height / background.height;
      const scale = Math.max(scaleX, scaleY);
      background.setScale(scale);
      background.setDepth(-1000);
      background.setAlpha(0);

      // Fade in background
      this.tweens.add({
        targets: background,
        alpha: 1,
        duration: 2000,
        ease: 'Power2.easeOut'
      });
    }

    // After background fades in, drop in other aliens
    this.time.delayedCall(1000, () => {
      console.log('👽 Step 7: Other aliens dropping in from top');
     
    });

    this.cutsceneReadyText = this.add.text(dimensions.width / 2, 180, 'Brighton i360\r\ninnocent tourist attraction.... or is it?', {
      fontSize: '24px',
      color: '#00ff00',
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5).setDepth(1000);

    this.time.delayedCall(2500, () => {
      if (this.cutsceneReadyText) {
        this.cutsceneReadyText.destroy();
        this.cutsceneReadyText = undefined;
      }
    });

  }

  step7_AliensDropIn(dimensions: ReturnType<typeof getGameDimensions>, seagulls: Phaser.GameObjects.Sprite[]) {
    console.log('🎯 Step 7: Traffic wardens and tourists dropping in');

    const formation = getInvaderFormation(dimensions);
    const tempAliens: Phaser.GameObjects.Sprite[] = [];

    // Create aliens for top/middle rows (2 taxi + 3 traffic warden = 5 rows total)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < formation.cols; col++) {
        const finalX = (dimensions.width - (formation.cols * formation.spacing)) / 2 + (col * formation.spacing);
        const finalY = formation.startY + (row * 41);

        // Choose alien type based on row - match createInvaders logic with theme awareness
        let alienType: string;
        let alienAnimKey: string | null = "";
        if (row <= 1) {
          // Top 2 rows - Brighton taxis (alien2)
          alienAnimKey = themeManager.getCurrentAssetKey('alien2_anim');
          alienType = themeManager.getCurrentAssetKey('alien2_frame01');

          if (!this.textures.exists(alienType)) {
            alienType = this.textures.exists('invader_green_1') ? 'invader_green_1' : 'alien2_frame01';
          }
        } else {
          // Middle 3 rows (2-4) - Brighton traffic wardens (alien3)
          alienAnimKey = themeManager.getCurrentAssetKey('alien3_anim');
          alienType = themeManager.getCurrentAssetKey('alien3_frame01');
          if (!this.textures.exists(alienType)) {
            alienType = this.textures.exists('invader_blue_1') ? 'invader_blue_1' : 'invader_green_1';
          }
        }

        const alien = this.add.sprite(finalX, -100, alienType);
        if (this.anims.exists(alienAnimKey)) {
          alien.play(alienAnimKey);
        }
        tempAliens.push(alien);

        // Drop down with bounce
        this.tweens.add({
          targets: alien,
          y: finalY,
          duration: 1000,
          delay: row * 200 + col * 50,
          ease: 'Bounce.easeOut'
        });
      }
    }

    // After all aliens are in place, finish cutscene
    this.time.delayedCall(3000, () => {
      console.log('🎬 All cutscene phases complete, finishing');
      this.finishI360CutsceneComplete([...seagulls, ...tempAliens]);
    });
  }

  finishI360CutsceneComplete(tempAliens: Phaser.GameObjects.Sprite[]) {
    console.log('✅ i360 cutscene complete, transitioning to themed gameplay');

    // Spike already retracted during UFO detachment - no need to retract again

    // Destroy temporary sprites
    tempAliens.forEach(alien => alien.destroy());

    // Create real game invaders for themed gameplay
    this.createInvaders();

    // Start wave music after cutscene completion
    try {
      console.log(`🎵 Starting wave ${this.wave} music after cutscene completion`);
      getAudioManager().playWaveMusic(this.wave);
    } catch (e) {
      console.warn('AudioManager not available for post-cutscene wave music');
    }

    // End cutscene mode
    this.cutsceneActive = false;
    this.gameStarted = true;
    this.waveTransitionInProgress = false;

    // Show brief ready message
    const dimensions = getGameDimensions();
    const readyText = this.add.text(dimensions.width / 2, dimensions.height / 2, 'BRIGHTON INVASION!', {
      fontSize: '36px',
      color: '#00ff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(1000);

    this.tweens.add({
      targets: readyText,
      alpha: 0,
      duration: 2000,
      onComplete: () => readyText.destroy()
    });
  }


  showWaveCutscene(isInitialWave: boolean = false) {
    // Clear any existing cutscene text first
    if (this.cutsceneWaveText) {
      this.cutsceneWaveText.destroy();
    }
    if (this.cutsceneReadyText) {
      this.cutsceneReadyText.destroy();
    }
    
    // Stop any current player movement (but keep keyboard controls active)
    this.player.setVelocityX(0);
    
    // Block firing during cutscene
    this.cutsceneActive = true;
    
    const dimensions = getGameDimensions();
    
    // Wave announcement text
    this.cutsceneWaveText = this.add.text(dimensions.width / 2, dimensions.height / 2, `WAVE ${this.wave}`, {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
    
    this.cutsceneReadyText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 60, 'GET READY!', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
    
    // Flash effect
    this.tweens.add({
      targets: [this.cutsceneWaveText, this.cutsceneReadyText],
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: 3
    });
    
    // Remove cutscene and start new wave after 2 seconds
    this.time.delayedCall(2000, () => {
      if (this.cutsceneWaveText) {
        this.cutsceneWaveText.destroy();
        this.cutsceneWaveText = undefined;
      }
      if (this.cutsceneReadyText) {
        this.cutsceneReadyText.destroy();
        this.cutsceneReadyText = undefined;
      }
      
      // Clear existing invaders before creating new ones (but not for initial wave)
      if (!isInitialWave) {
        this.invaders.children.entries.forEach((invader) => {
          invader.destroy();
        });
      }
      
      this.createInvaders();

      // Start wave music after cutscene
      try {
        console.log('🎵 Playing wave music for wave', this.wave);
        getAudioManager().playWaveMusic(this.wave);
      } catch (e) {
        // Audio manager not ready yet - ignore
      }

      // Reset the wave transition flags
      this.waveTransitionInProgress = false;
      this.cutsceneActive = false; // Re-enable firing
      this.gameStarted = true; // Now allow win condition checks
    });
  }

  gameOver() {
    console.log('Game Over! Score:', this.score);

    // Play game over sound
    try {
      getAudioManager().gameOver();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Stop player movement immediately
    this.player.setVelocityX(0);
    this.gameStarted = false; // Disable all game controls

    // Create ultimate death explosion at player position
    this.createUltimatePlayerDeathExplosion(this.player.x, this.player.y);

    // Delay the fade to let the explosion play
    this.time.delayedCall(800, () => {
      // Fade out gameplay
      this.cameras.main.fade(500, 0, 0, 0);
    });
    this.time.delayedCall(1300, () => { // Delayed by explosion duration (800) + fade (500)
      this.cameras.main.resetFX();
      const centerX = this.cameras.main.centerX;
      const centerY = this.cameras.main.centerY;
      const gameOverText = this.add.text(centerX, centerY, 'GAME OVER', {
        fontSize: '64px',
        color: '#ff0044',
        fontFamily: 'monospace',
        stroke: '#fff',
        strokeThickness: 6
      }).setOrigin(0.5);
      this.tweens.add({
        targets: gameOverText,
        scale: { from: 0.5, to: 1.2 },
        yoyo: true,
        duration: 800
      });
    /*  this.add.text(centerX, centerY + 80, `Score: ${this.score}`, {
        fontSize: '32px',
        color: '#fff',
        fontFamily: 'monospace',
        stroke: '#000',
        strokeThickness: 4
      }).setOrigin(0.5);*/
      // Show for 2s, then go to Results
      this.destroy();
      this.time.delayedCall(2000, () => this.scene.start('Results', { score: this.score }));
    });
  }

  createExplosion(x: number, y: number) {
    // Use themed explosion sprite
    const explosionKey = themeManager.getCurrentAssetKey('explosion_1');
    const explosion = this.add.sprite(x, y, explosionKey);
    this.explosions.add(explosion);

    // Play themed explosion animation
    const animKey = themeManager.getCurrentAssetKey('explosion_anim');
    if (this.anims.exists(animKey)) {
      explosion.play(animKey);
    }

    // Remove explosion when animation completes
    explosion.on('animationcomplete', () => {
      explosion.destroy();
    });
  }

  createMassivePlayerExplosion(x: number, y: number) {
    const currentTheme = themeManager.getCurrentTheme();

    // Only create massive explosion for Brighton theme, use regular for classic
    if (currentTheme.name === 'classic') {
      this.createExplosion(x, y);
      return;
    }

    console.log('💥 Creating massive Brighton player death explosion!');

    // Multiple large explosions at different scales and positions
    for (let i = 0; i < 5; i++) {
      const offsetX = (Math.random() - 0.5) * 80; // Random spread
      const offsetY = (Math.random() - 0.5) * 80;
      const delay = i * 100; // Staggered timing

      this.time.delayedCall(delay, () => {
        const explosion = this.add.sprite(x + offsetX, y + offsetY, 'explosion_1');
        this.explosions.add(explosion);

        // Make explosions much larger
        explosion.setScale(2 + Math.random() * 1.5); // Scale 2-3.5x
        explosion.setAlpha(0.8 + Math.random() * 0.2); // Slight transparency variation

        // Play explosion animation
        explosion.play('explosion_anim');

        // Remove explosion when animation completes
        explosion.on('animationcomplete', () => {
          explosion.destroy();
        });
      });
    }

    // Screen shake effect
    this.cameras.main.shake(800, 0.02);

    // Bright flash effect
    this.cameras.main.flash(300, 255, 100, 50, true); // Orange flash

    // Create particle burst effect
    for (let i = 0; i < 15; i++) {
      const particle = this.add.circle(x, y, 3, 0xff4400);
      particle.setAlpha(0.8);

      const angle = (i / 15) * Math.PI * 2;
      const speed = 150 + Math.random() * 100;

      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0.1,
        duration: 800 + Math.random() * 400,
        ease: 'Power2.easeOut',
        onComplete: () => particle.destroy()
      });
    }
  }

  createUltimatePlayerDeathExplosion(x: number, y: number) {
    console.log('💀💥 ULTIMATE PLAYER DEATH EXPLOSION!');

    // Create the most massive explosion when player completely dies
    const currentTheme = themeManager.getCurrentTheme();

    // For classic theme, just do multiple regular explosions
    if (currentTheme.name === 'classic') {
      for (let i = 0; i < 3; i++) {
        this.time.delayedCall(i * 150, () => {
          this.createExplosion(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60);
        });
      }
      return;
    }

    // Brighton theme: MAXIMUM CARNAGE
    // 10 massive explosions with enormous scale
    for (let i = 0; i < 10; i++) {
      const offsetX = (Math.random() - 0.5) * 120; // Even bigger spread
      const offsetY = (Math.random() - 0.5) * 120;
      const delay = i * 80; // Faster succession

      this.time.delayedCall(delay, () => {
        const explosion = this.add.sprite(x + offsetX, y + offsetY, 'explosion_1');
        this.explosions.add(explosion);

        // MASSIVE scale - 3-5x size
        explosion.setScale(3 + Math.random() * 2);
        explosion.setAlpha(0.7 + Math.random() * 0.3);

        explosion.play('explosion_anim');
        explosion.on('animationcomplete', () => {
          explosion.destroy();
        });
      });
    }

    // INTENSE screen shake
    this.cameras.main.shake(1500, 0.04);

    // Multiple flash effects
    this.cameras.main.flash(200, 255, 255, 255, true); // White flash
    this.time.delayedCall(300, () => {
      this.cameras.main.flash(400, 255, 50, 0, true); // Orange flash
    });

    // HUGE particle burst
    for (let i = 0; i < 25; i++) {
      const particle = this.add.circle(x, y, 4, 0xff0000);
      particle.setAlpha(0.9);

      const angle = (i / 25) * Math.PI * 2;
      const speed = 200 + Math.random() * 150;

      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0.1,
        duration: 1000 + Math.random() * 500,
        ease: 'Power2.easeOut',
        onComplete: () => particle.destroy()
      });
    }
  }

  handleUFOs() {
    const currentTime = this.time.now;
    const ufoSpawnDelay = GameMechanics.getUFOSpawnDelay(this.wave);
    
    // Spawn UFO if enough time has passed (gets more frequent each wave)
    if (currentTime - this.lastUFOSpawn > ufoSpawnDelay) {
      this.spawnUFO();
      this.lastUFOSpawn = currentTime;
    }
  }

  handleFlyingCharacters() {
    const currentTime = this.time.now;

    // Initialize lastFlyingCharacterSpawn if not set (prevents immediate spawn at game start)
    if (this.lastFlyingCharacterSpawn === 0) {
      this.lastFlyingCharacterSpawn = currentTime;
      console.log(`🐦 Flying character timer initialized at ${currentTime}ms`);
      return;
    }

    // Only spawn flying characters after some regular gameplay has occurred
    // Wait for at least 15 seconds in this scene AND at least some aliens destroyed
    const minimumSceneTime = 15000; // 15 seconds in current scene
    const minAliensDestroyed = 3; // At least 3 aliens destroyed

    if (currentTime < minimumSceneTime) {
      return; // Too early in this scene
    }

    // Check if we've destroyed enough aliens (simple heuristic)
    const currentAlienCount = this.invaders.children.size;
    const startingAlienCount = GAME_MECHANICS.wave.baseInvaderCount.rows * GAME_MECHANICS.wave.baseInvaderCount.cols;
    const aliensDestroyed = startingAlienCount - currentAlienCount;

    if (aliensDestroyed < minAliensDestroyed) {
      return; // Not enough action yet
    }

    // Flying characters spawn every 25 seconds after conditions met
    const flyingCharacterSpawnDelay = 25000; // 25 seconds between spawns

    // Spawn flying character if enough time has passed
    if (currentTime - this.lastFlyingCharacterSpawn > flyingCharacterSpawnDelay) {
      console.log(`🐦 Flying character conditions met: scene time ${currentTime}ms, aliens destroyed ${aliensDestroyed}`);
      this.spawnFlyingCharacter();
      this.lastFlyingCharacterSpawn = currentTime;
    }
  }

  spawnUFO() {
    // Don't spawn UFOs during cutscene
    if (this.cutsceneActive) {
      console.log('🎬 Skipping UFO spawn - cutscene in progress');
      return;
    }

    console.log('🛸 Spawning UFO... (60% chance to drop weapon when destroyed)');
    const dimensions = getGameDimensions();
    const side = Math.random() < 0.5 ? 'left' : 'right';
    const height = 50 + Math.random() * 100; // Random height between 50-150
    
    let startX, velocityX;
    if (side === 'left') {
      startX = -50; // Start just off-screen left
      velocityX = 80; // Move right at reasonable speed
    } else {
      startX = dimensions.width + 50; // Start just off-screen right  
      velocityX = -80; // Move left at reasonable speed
    }
    
    // Theme-aware UFO sprite selection using new generic lookup
    const currentTheme = themeManager.getCurrentTheme();
    let ufoTexture: string;
    let ufoAnimKey: string | null;

    if (currentTheme.name === 'classic') {
      ufoTexture = 'ufo'; // Classic uses simple 'ufo' key
      ufoAnimKey = null; // Classic UFO doesn't animate (single sprite)
    } else {
      ufoTexture = themeManager.getCurrentAssetKey('ufo_frame01');
      ufoAnimKey = themeManager.getCurrentAssetKey('ufo_anim');
    }

    console.log(`🛸 Creating UFO with texture: ${ufoTexture}, animation: ${ufoAnimKey}`);

    const ufo = this.physics.add.sprite(startX, height, ufoTexture);
    this.ufos.add(ufo); // Add to group first

    // Start Brighton i360 animation if available
    if (ufoAnimKey && this.anims.exists(ufoAnimKey)) {
      ufo.play(ufoAnimKey);
    }

    ufo.setData('hasDroppedBomb', false);

    // Theme-aware scaling - match cutscene UFO size
    if (currentTheme.name === 'classic') {
      ufo.setScale(2); // Classic UFO (48x24) needs to be bigger
    } else {
      ufo.setScale(1); // Themed UFOs (160x80) use natural size to match cutscene
    }

    ufo.setDepth(100); // Ensure it's on top
    
    // Set velocity after adding to group and configuring sprite
    if (ufo.body) {
      ufo.body.setVelocityX(velocityX);
    } else {
      console.error('UFO has no physics body!');
    }
    
    
    // Schedule attack at random point during flight
    const attackTime = 2000 + Math.random() * 3000; // 2-5 seconds after spawn
    this.time.delayedCall(attackTime, () => {
      if (ufo.active && !ufo.getData('hasDroppedBomb')) {
        if (currentTheme.name === 'brighton') {
          // Brighton theme: Fire targeted laser shots
          this.fireUFOLasers(ufo);
        } else {
          // Classic theme: Drop bomb
          this.dropUFOBomb(ufo.x, ufo.y);
        }
        ufo.setData('hasDroppedBomb', true);
      }
    });
  }

  spawnFlyingCharacter() {
    // Don't spawn during cutscenes
    if (this.cutsceneActive) {
      console.log('🎬 Skipping flying character spawn - cutscene in progress');
      return;
    }

    console.log('🐦 Spawning flying character... (always drops weapon when shot)');
    const dimensions = getGameDimensions();
    const side = Math.random() < 0.5 ? 'left' : 'right';

    // Fly under the aliens, around middle-low area of screen
    const height = dimensions.height * 0.4 + Math.random() * dimensions.height * 0.2; // 40-60% down screen

    let startX, velocityX;
    if (side === 'left') {
      startX = -50; // Start just off-screen left
      velocityX = 120; // Slightly faster than UFOs
    } else {
      startX = dimensions.width + 50; // Start just off-screen right
      velocityX = -120; // Move left at faster speed
    }

    // For classic theme, use invader sprite as flying character
    // (User said they'll think about the image, so using placeholder for now)
    const currentTheme = themeManager.getCurrentTheme();
    let characterTexture = 'invader_green_1'; // Default to green invader for classic
    let characterAnimKey = null;

    // In the future, could use Brighton-specific sprites
    if (currentTheme.name === 'brighton' && this.textures.exists('alien1_frame01')) {
      characterTexture = 'alien1_frame01';
      characterAnimKey = 'alien1_anim';
    }

    console.log(`🎨 Creating flying character: texture=${characterTexture}, position=(${startX}, ${height}), theme=${currentTheme.name}`);

    const character = this.physics.add.sprite(startX, height, characterTexture);
    console.log(`✅ Sprite created: ${character ? 'SUCCESS' : 'FAILED'}, texture exists: ${this.textures.exists(characterTexture)}`);

    this.flyingCharacters.add(character);
    console.log(`📦 Added to flyingCharacters group. Group size: ${this.flyingCharacters.children.size}`);

    // Start animation if available
    if (characterAnimKey && this.anims.exists(characterAnimKey)) {
      character.play(characterAnimKey);
      console.log(`🎬 Started animation: ${characterAnimKey}`);
    }

    // Scale down slightly to differentiate from main aliens
    character.setScale(0.8);
    character.setTint(0xffff88); // Yellow tint to indicate it's special
    character.setDepth(100); // Make sure it's visible above other sprites
    console.log(`🎯 Applied styling: scale=0.8, tint=yellow, depth=100`)

    // Set up circular movement at screen center
    const centerX = dimensions.width / 2;
    const centerY = height;
    character.setData('isCircular', true);
    character.setData('originalX', centerX);
    character.setData('originalY', centerY);
    character.setData('circleRadius', 80 + Math.random() * 120); // Large random radius 80-200px
    character.setData('circleSpeed', 1.0 + Math.random() * 1.5); // Random speed 1.0-2.5
    character.setData('circlePhase', Math.random() * Math.PI * 2); // Random starting phase
    character.setData('spawnTime', this.time.now); // Track spawn time for drift and despawn

    // Position at starting point of circle
    const startPhase = character.getData('circlePhase');
    const radius = character.getData('circleRadius');
    character.x = centerX + Math.cos(startPhase) * radius;
    character.y = centerY + Math.sin(startPhase) * radius * 0.5; // Elliptical

    console.log(`🔄 Flying character spawned with circular movement - radius ${radius.toFixed(0)}px, center (${centerX}, ${centerY})`);
  }

  dropUFOBomb(x: number, y: number) {
    const bomb = this.physics.add.sprite(x, y + 20, 'ufo_bomb');
    this.ufoBombs.add(bomb); // Add to group first

    // Set velocity after adding to group
    if (bomb.body) {
      bomb.body.setVelocityY(150); // Slower than regular bullets
    }

    bomb.setScale(1.5); // Make bomb more visible
    bomb.setTint(0x00ff00); // Green tint
  }

  fireUFOLasers(ufo: Phaser.Physics.Arcade.Sprite) {
    console.log('🔫 Brighton UFO firing targeted laser shots');

    const playerX = this.player.x;
    const playerY = this.player.y;

    // Fire three targeted laser shots with slight spread
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 300, () => {
        if (ufo.active) {
          // Play alien shoot sound for laser firing
          try {
            getAudioManager().alienShoot();
            console.log(`🔊 Playing alien_shoot sound for UFO laser ${i + 1}`);
          } catch (e) {
            console.warn('Could not play alien_shoot sound:', e);
          }

          // Calculate target position with slight randomization for each shot
          const spread = 40; // pixels of spread
          const targetX = playerX + (Math.random() - 0.5) * spread;
          const targetY = playerY + (Math.random() - 0.5) * spread;

          // Create laser beam as a graphics object
          const angle = Phaser.Math.Angle.Between(ufo.x, ufo.y, targetX, targetY);
          const laserLength = 30; // Length of the laser beam

          // Create laser graphics
          const laser = this.add.graphics();
          laser.lineStyle(3, 0xff4444, 0.9); // Thick red line
          laser.beginPath();
          laser.moveTo(0, -laserLength / 2);
          laser.lineTo(0, laserLength / 2);
          laser.strokePath();

          // Position and rotate laser
          laser.x = ufo.x;
          laser.y = ufo.y + 20;
          laser.rotation = angle + Math.PI / 2;

          // Convert to physics sprite for collision detection
          const laserSprite = this.physics.add.sprite(ufo.x, ufo.y + 20, null);
          laserSprite.setSize(6, laserLength); // Small collision box
          laserSprite.setVisible(false); // Hide the invisible collision sprite
          this.ufoLasers.add(laserSprite);

          // Calculate velocity for 2-second travel time
          const speed = 200; // Much faster - pixels per second
          const velocityX = Math.cos(angle) * speed;
          const velocityY = Math.sin(angle) * speed;

          if (laserSprite.body) {
            laserSprite.body.setVelocity(velocityX, velocityY);
          }

          // Make the graphics follow the physics sprite
          const updateLaserGraphics = () => {
            if (laserSprite.active && laser.active) {
              laser.x = laserSprite.x;
              laser.y = laserSprite.y;
            } else {
              laser.destroy();
            }
          };

          // Update graphics position every frame
          this.physics.world.on('worldstep', updateLaserGraphics);

          // Clean up the graphics when sprite is destroyed
          laserSprite.on('destroy', () => {
            laser.destroy();
            this.physics.world.off('worldstep', updateLaserGraphics);
          });

          console.log(`🎯 UFO laser ${i + 1} fired at player position with speed ${speed}`);
        }
      });
    }
  }

  hitUFO(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, ufo: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    // During cutscenes, bullets pass through UFOs without causing damage
    if (this.cutsceneActive) {
      console.log('🎬 Cutscene active: bullet passes through UFO without damage');
      return; // Don't destroy bullet or UFO during cutscenes
    }

    (bullet as Phaser.GameObjects.GameObject).destroy();

    const u = ufo as Phaser.Physics.Arcade.Sprite;
    
    // Big explosion for UFO
    this.createExplosion(u.x, u.y);

    // Play UFO destruction sound
    try {
      getAudioManager().ufoDestroy();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Bonus points!
    this.score += 500;
    this.scoreText.setText(`Score: ${this.score}`);
    
    // Chance to drop weapon
    const ufoDropRoll = Math.random();
    console.log(`🛸 UFO destruction weapon drop roll: ${ufoDropRoll.toFixed(3)} (need < ${WEAPON_DROP_SYSTEM.drops.ufoDropChance})`);
    if (ufoDropRoll < WEAPON_DROP_SYSTEM.drops.ufoDropChance) {
      console.log('✅ UFO destruction triggered weapon drop!');
      this.triggerWeaponDrop(u.x, u.y);
    } else {
      console.log('❌ UFO destroyed - no weapon drop this time');
    }
    
    (ufo as Phaser.GameObjects.GameObject).destroy();
  }

  hitFlyingCharacter(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, character: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    // During cutscenes, bullets pass through flying characters without causing damage
    if (this.cutsceneActive) {
      console.log('🎬 Cutscene active: bullet passes through flying character without damage');
      return; // Don't destroy bullet or character during cutscenes
    }

    (bullet as Phaser.GameObjects.GameObject).destroy();

    const c = character as Phaser.Physics.Arcade.Sprite;

    // Small explosion for flying character
    this.createExplosion(c.x, c.y);

    // Play alien destruction sound (similar audio)
    try {
      getAudioManager().alienDestroy();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Bonus points (less than UFO but more than regular aliens)
    this.score += 100;
    this.scoreText.setText(`Score: ${this.score}`);

    // ALWAYS drop weapon when flying character is shot (guaranteed drop with proper delivery)
    console.log('🎯 Flying character destroyed - guaranteed weapon drop!');
    this.triggerFlyingCharacterWeaponDrop(c.x, c.y);

    (character as Phaser.GameObjects.GameObject).destroy();
  }

  triggerFlyingCharacterWeaponDrop(x: number, y: number) {
    console.log(`🎯 Flying character weapon drop triggered at ${x}, ${y}`);

    // Flying characters always drop common weapons with parachute delivery
    const rarity = 'common';
    console.log(`🎁 Flying character guaranteed rarity: ${rarity}`);

    // Get the weapon that will be dropped
    const weaponDef = this.getRandomWeaponOfRarity(rarity);
    console.log(`🔫 Flying character weapon: ${weaponDef?.name || 'NONE'} (${weaponDef?.id || 'null'})`);

    // Check if weapon definition is valid
    if (!weaponDef) {
      console.error('❌ No weapon definition found for rarity: ' + rarity);
      return;
    }

    // Flying characters use parachute drop (same as supply planes)
    console.log('🪂 Flying character calling dropParachute...');
    this.dropParachute(x, y, rarity);
    console.log('✅ Flying character weapon drop method completed');
  }

  playerHitByBomb(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bomb: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const b = bomb as Phaser.Physics.Arcade.Sprite;

    // Check shields first
    if (this.activeShield === 'phaseShield') {
      console.log('👻 Bomb passed through phase shield!');
      return; // No damage
    }

    if (this.activeShield === 'energyShield') {
      console.log('🛡️ Bomb absorbed by energy shield!');
      // Show shield absorption effect
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 60, 0x00ff88, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });
      (bomb as Phaser.GameObjects.GameObject).destroy();
      return; // No damage
    }

    if (this.activeShield === 'reflectShield') {
      console.log('🔄 Bomb absorbed by reflect shield!');
      // Show golden shield effect (bombs can't be reflected, just absorbed)
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 60, 0x88ff00, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });
      (bomb as Phaser.GameObjects.GameObject).destroy();
      return; // No damage
    }

    // Create shockwave explosion at bomb location
    this.createShockwave(b.x, b.y);

    (bomb as Phaser.GameObjects.GameObject).destroy();

    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);

    // Play player hit sound
    try {
      getAudioManager().playerHit();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Create massive explosion at player position (bomb hits are devastating!)
    this.createMassivePlayerExplosion(this.player.x, this.player.y);

    // Bigger flash effect for bomb hit
    this.player.setTint(0xff0000);
    this.time.delayedCall(300, () => {
      this.player.clearTint();
    });
    
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  bombHitBarrier(bomb: Phaser.Types.Physics.Arcade.GameObjectWithBody, _barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const b = bomb as Phaser.Physics.Arcade.Sprite;

    // Play explosion sound for bomb barrier hit
    try {
      getAudioManager().alienDestroy(); // This uses alternating explosion1/explosion2
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Create shockwave that destroys multiple barrier blocks
    this.createShockwave(b.x, b.y);
    this.destroyBarriersInRadius(b.x, b.y, 50);

    (bomb as Phaser.GameObjects.GameObject).destroy();
  }

  playerHitByLaser(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, laser: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const l = laser as Phaser.Physics.Arcade.Sprite;

    // Check shields first
    if (this.activeShield === 'phaseShield') {
      console.log('👻 Laser passed through phase shield!');
      return; // No damage
    }

    if (this.activeShield === 'energyShield') {
      console.log('🛡️ Laser absorbed by energy shield!');
      // Show shield absorption effect
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 50, 0x00ff88, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });
      (laser as Phaser.GameObjects.GameObject).destroy();
      return; // No damage
    }

    if (this.activeShield === 'reflectShield') {
      console.log('🔄 Laser reflected by reflect shield!');
      // Show golden shield reflection effect
      const shieldFlash = this.add.circle(this.player.x, this.player.y, 50, 0x88ff00, 0.8);
      this.tweens.add({
        targets: shieldFlash,
        scaleX: 2,
        scaleY: 2,
        alpha: 0,
        duration: 400,
        onComplete: () => shieldFlash.destroy()
      });

      // Reflect the laser back towards UFOs (reverse its velocity)
      const laserSprite = l as Phaser.Physics.Arcade.Sprite;
      if (laserSprite.body) {
        laserSprite.body.velocity.set(-laserSprite.body.velocity.x, -laserSprite.body.velocity.y);
        // Change laser color to indicate it's reflected
        // Note: This would need visual implementation for the graphics object
        console.log('⚡ Laser velocity reversed - now targeting UFOs!');
      }
      return; // No damage to player
    }

    // Create small explosion effect
    this.createExplosion(l.x, l.y);

    (laser as Phaser.GameObjects.GameObject).destroy();

    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);

    // Play player hit sound
    try {
      getAudioManager().playerHit();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }

    // Flash effect for laser hit
    this.player.setTint(0xff4444);
    this.time.delayedCall(200, () => {
      this.player.clearTint();
    });

    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  laserHitBarrier(laser: Phaser.Types.Physics.Arcade.GameObjectWithBody, barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    // Lasers hit barriers just like regular bullets
    this.hitBarrier(laser, barrier);
  }

  createShockwave(x: number, y: number) {
    const shockwave = this.add.sprite(x, y, 'shockwave_1');
    this.shockwaves.add(shockwave);
    
    // Play shockwave animation
    shockwave.play('shockwave_anim');
    
    // Remove shockwave when animation completes
    shockwave.on('animationcomplete', () => {
      shockwave.destroy();
    });
  }

  destroyBarriersInRadius(centerX: number, centerY: number, radius: number) {
    this.barriers.children.entries.forEach((barrier) => {
      const b = barrier as Phaser.Physics.Arcade.Sprite;
      const distance = Phaser.Math.Distance.Between(centerX, centerY, b.x, b.y);
      if (distance < radius) {
        b.destroy();
      }
    });
  }

  // Weapon Drop System Methods
  handleWeaponDrops() {
    // Update supply planes
    this.supplyPlanes.children.entries.forEach((plane) => {
      const p = plane as Phaser.Physics.Arcade.Sprite;
      // Clean up planes that go off screen
      if (p.x > this.cameras.main.width + 100) {
        p.destroy();
      }
    });

    // Update parachutes
    this.parachutes.children.entries.forEach((parachute) => {
      const p = parachute as Phaser.Physics.Arcade.Sprite;
      // Clean up parachutes that hit ground
      if (p.y > this.cameras.main.height) {
        p.destroy();
      }
    });

    // Update meteors
    this.meteors.children.entries.forEach((meteor) => {
      const m = meteor as Phaser.Physics.Arcade.Sprite;
      // Clean up meteors that go off screen
      if (m.y > this.cameras.main.height + 50) {
        m.destroy();
      }
    });

    // Clean up expired weapon drops and handle boundary conditions
    this.weaponDrops.children.entries.forEach((drop) => {
      const d = drop as Phaser.Physics.Arcade.Sprite;
      const spawnTime = d.getData('spawnTime') || 0;
      const currentTime = this.time.now;
      const timeSinceSpawn = currentTime - spawnTime;

      // Check if weapon drop has reached the bottom (player level)
      const dimensions = getGameDimensions();
      const playerGroundY = dimensions.height - 60; // Same level as player
      const rarity = d.getData('rarity');

      if (d.y >= playerGroundY && d.body) {
        // Only rare and legendary weapons stick at player level
        if (rarity === 'rare' || rarity === 'legendary') {
          // Stop the drop at player level so it can be collected
          d.y = playerGroundY;
          d.body.velocity.set(0, 0);
          d.body.immovable = true;
        } else {
          // Common and uncommon weapons fall off the bottom and are lost
          d.destroy();
          return; // Skip further processing for destroyed drop
        }
      }

      // Only expire if the crate has landed (low velocity)
      const velocity = Math.abs(d.body?.velocity.y || 0);
      const isLanded = velocity < 10;

      // Debug logging for first few seconds
      if (timeSinceSpawn < 5000 && Math.floor(timeSinceSpawn / 1000) !== Math.floor((timeSinceSpawn - 16) / 1000)) {
        console.log(`Crate at ${d.x.toFixed(0)}, ${d.y.toFixed(0)} - velocity: ${velocity.toFixed(1)}, landed: ${isLanded}, age: ${(timeSinceSpawn/1000).toFixed(1)}s`);
      }

      if (isLanded) {
        // Flash warning when about to expire
        if (timeSinceSpawn > WEAPON_DROP_SYSTEM.drops.expireTime - WEAPON_DROP_SYSTEM.drops.flashWarningTime) {
          d.setVisible(Math.floor(currentTime / 200) % 2 === 0); // Flash every 200ms
        }

        // Destroy if expired
        if (timeSinceSpawn > WEAPON_DROP_SYSTEM.drops.expireTime) {
          console.log(`Weapon crate expired at ${d.x}, ${d.y} after ${(timeSinceSpawn/1000).toFixed(1)} seconds`);
          d.destroy();
        }
      }
    });
  }

  triggerWeaponDrop(x: number, y: number, forceRarity?: string) {
    console.log(`Triggering weapon drop at ${x}, ${y}`);

    // Determine rarity
    let rarity = forceRarity;
    if (!rarity) {
      const roll = Math.random();
      console.log(`🎲 Rarity roll: ${roll.toFixed(3)} (Legendary: ${WEAPON_DROP_SYSTEM.rarityChances.legendary}, Rare: ${WEAPON_DROP_SYSTEM.rarityChances.rare})`);

      if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary) {
        rarity = 'legendary';
      } else if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary + WEAPON_DROP_SYSTEM.rarityChances.rare) {
        rarity = 'rare';
      } else if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary + WEAPON_DROP_SYSTEM.rarityChances.rare + WEAPON_DROP_SYSTEM.rarityChances.uncommon) {
        rarity = 'uncommon';
      } else {
        rarity = 'common';
      }
    }

    console.log(`🎁 Selected rarity: ${rarity}`);

    // Get the weapon that will be dropped
    const weaponDef = this.getRandomWeaponOfRarity(rarity);
    console.log(`🔫 Weapon selected: ${weaponDef?.name || 'NONE'} (${weaponDef?.id || 'null'}) - Expected rarity: ${rarity}, Actual rarity: ${weaponDef?.rarity}`);

    // Choose delivery method based on rarity (original behavior restored)
    if (rarity === 'rare' || rarity === 'legendary') {
      console.log('🌌 Spawning meteor drop');
      this.spawnMeteorDrop(x, y, rarity);
    } else {
      console.log('🛩️ Spawning supply plane drop');
      this.spawnSupplyPlaneDrop(x, y, rarity);
    }
  }

  spawnDirectWeaponDrop(x: number, y: number, rarity: string) {
    console.log(`🎁 Creating direct weapon drop at ${x}, ${y} with rarity ${rarity}`);

    // Get themed weapon crate texture using new lookup system
    const weaponKey = `weapon_${rarity}`;
    let crateTexture = themeManager.getCurrentAssetKey(weaponKey);
    console.log(`📦 Using weapon crate texture: ${crateTexture} (from base key: ${weaponKey})`);

    // Fallback to generic weapon crate if themed weapon doesn't exist
    if (!this.textures.exists(crateTexture)) {
      crateTexture = `weapon_crate_${rarity}`;
      console.log(`❌ Themed weapon not found, using generic crate: ${crateTexture}`);
    }

    // Final texture check
    if (!this.textures.exists(crateTexture)) {
      console.error(`❌ Crate texture does not exist: ${crateTexture}`);
      // Fallback to a basic texture that should exist
      crateTexture = 'player'; // Use player texture as emergency fallback
      console.log(`🔄 Fallback to texture: ${crateTexture}`);
    }

    // Create weapon crate directly at position
    console.log(`🏗️ Creating sprite with texture: ${crateTexture} at (${x}, ${y})`);
    const crate = this.physics.add.sprite(x, y, crateTexture);
    console.log(`🎯 Sprite created successfully:`, crate ? 'YES' : 'NO');
    this.weaponDrops.add(crate);
    console.log(`📦 Added to weaponDrops group. Group size:`, this.weaponDrops.children.size);

    // Set up crate data
    crate.setData('rarity', rarity);
    crate.setData('spawnTime', this.time.now);
    crate.setData('weaponType', this.getRandomWeaponOfRarity(rarity));

    // Set up physics properties first
    crate.setBounce(0.05); // Minimal bounce when hitting ground
    crate.setCollideWorldBounds(true);
    crate.setDrag(150); // High drag to settle quickly

    // Add falling physics with delay to ensure physics body is ready
    this.time.delayedCall(10, () => {
      if (crate.body) {
        crate.setVelocity(Phaser.Math.Between(-30, 30), 50); // Small sideways spread and downward velocity
        console.log(`🎯 Applied velocity to crate: sideways ${crate.body.velocity.x}, downward ${crate.body.velocity.y}`);
      }
    });

    // Add flashing effect when weapon drop appears
    this.createWeaponDropFlash(crate, rarity);

    console.log(`✅ Direct weapon drop created: ${crateTexture} at (${x}, ${y})`);
  }

  spawnSupplyPlaneDrop(targetX: number, _targetY: number, rarity: string) {
    console.log(`Spawning supply plane for ${rarity} weapon, target: ${targetX}`);

    // Theme-aware supply plane texture using theme manager
    const planeTexture = themeManager.getCurrentAssetKey('supply_plane');

    // Spawn plane off-screen left
    const plane = this.physics.add.sprite(-60, 50, planeTexture);
    this.supplyPlanes.add(plane); // Add to group first
    plane.setVelocityX(WEAPON_DROP_SYSTEM.delivery.planeSpeed); // Then set velocity

    console.log(`Plane spawned at ${plane.x}, ${plane.y} with velocity ${plane.body?.velocity?.x || 'no body'}`);

    // Schedule parachute drop when plane reaches target
    const dropTime = (targetX + 60) / WEAPON_DROP_SYSTEM.delivery.planeSpeed * 1000;
    console.log(`Parachute drop scheduled in ${dropTime}ms`);
    
    this.time.delayedCall(dropTime, () => {
      if (plane.active) {
        console.log(`Dropping parachute at ${plane.x}, ${plane.y}`);
        this.dropParachute(plane.x, plane.y, rarity);
      } else {
        console.log('Plane was destroyed before parachute drop');
      }
    });
  }

  dropParachute(x: number, y: number, rarity: string) {
    console.log(`Creating parachute and crate at ${x}, ${y} for ${rarity} weapon`);

    // Create weapon crate with physics - use theme manager for consistent texture selection
    const currentTheme = themeManager.getCurrentTheme();
    let crateTexture: string;

    if (currentTheme.name === 'classic') {
      // Classic theme uses weapon_crate_ prefix for programmatic crates
      crateTexture = `weapon_crate_${rarity}`;
    } else {
      // Themed versions use weapon_ prefix for actual weapon sprites
      const weaponKey = `weapon_${rarity}`;
      crateTexture = themeManager.getCurrentAssetKey(weaponKey);
    }

    const crate = this.physics.add.sprite(x, y, crateTexture);
    this.weaponDrops.add(crate);

    // Add flashing effect when weapon drop appears
    this.createWeaponDropFlash(crate, rarity);

    // Set up crate physics for gentle falling with variable speed
    const baseSpeed = WEAPON_DROP_SYSTEM.delivery.parachuteSpeed; // 40
    const speedVariation = Phaser.Math.Between(baseSpeed, baseSpeed * 2.5); // 40-100 range
    
    crate.body.setGravityY(100 + Phaser.Math.Between(0, 50)); // Variable gravity
    crate.setCollideWorldBounds(true);
    crate.setBounce(0.1);
    crate.setDrag(30 + Phaser.Math.Between(-10, 20)); // Variable air resistance
    crate.setMaxVelocity(speedVariation, speedVariation);
    
    // Set crate data
    crate.setData('rarity', rarity);
    crate.setData('spawnTime', this.time.now);
    crate.setData('weaponType', this.getRandomWeaponOfRarity(rarity));
    
    // Only create parachute for generic crates, not themed weapon sprites
    let parachute: Phaser.GameObjects.Sprite | null = null;
    const isGenericCrate = crateTexture.startsWith('weapon_crate_');

    if (isGenericCrate) {
      // Create parachute for generic crates (visual only)
      const parachuteTexture = themeManager.getCurrentAssetKey('parachute');
      parachute = this.add.sprite(x, y - 20, parachuteTexture); // Closer gap (was -30)
      parachute.setScale(1.2); // Make it slightly bigger and more visible
      parachute.setAlpha(0.9); // Slightly transparent
      this.parachutes.add(parachute);
      console.log(`Created parachute at ${x}, ${y - 20} for generic crate`);
    } else {
      console.log(`Skipping parachute for themed weapon sprite: ${crateTexture}`);
    }

    // Store reference to parachute on the crate for cleanup
    crate.setData('parachute', parachute);
    crate.setData('parachuteTimer', null); // Will store timer reference
    
    // Update parachute to follow crate (only if parachute exists)
    let parachuteTimer: Phaser.Time.TimerEvent | null = null;

    if (parachute) {
      parachuteTimer = this.time.addEvent({
        delay: 50, // Update every 50ms
        callback: () => {
          if (crate.active && parachute && parachute.active) {
            parachute.x = crate.x;
            parachute.y = crate.y - 20; // Closer gap (was -35)

            // Remove parachute when crate has landed (low velocity OR near bottom)
            const dimensions = getGameDimensions();
            const nearBottom = crate.y > dimensions.height - 120; // Within 120px of bottom
            const lowVelocity = Math.abs(crate.body.velocity.y) < 5; // Increased from 2 to 5

            if (lowVelocity || nearBottom) {
              console.log(`Parachute removed - crate landed. Velocity: ${crate.body.velocity.y}, Y: ${crate.y}, nearBottom: ${nearBottom}`);
              // Fade out parachute instead of instant destroy
              this.tweens.add({
                targets: parachute,
                alpha: 0,
                duration: 500,
                onComplete: () => {
                  if (parachute) parachute.destroy();
                  if (parachuteTimer) parachuteTimer.destroy();
                }
              });
            }
          } else if (parachuteTimer) {
            parachuteTimer.destroy();
          }
        },
        loop: true
      });
    }
    
    // Store timer reference for cleanup
    crate.setData('parachuteTimer', parachuteTimer);

    console.log(`Created falling ${crateTexture} crate with parachute at ${x}, ${y}`);
  }

  spawnMeteorDrop(targetX: number, targetY: number, rarity: string) {
    console.log(`Spawning meteor for ${rarity} weapon, target: ${targetX}, ${targetY}`);

    // Play special sound for rare/legendary meteors
    try {
      getAudioManager().somethingAppeared();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Spawn meteor from random top edge
    const startX = targetX + Phaser.Math.Between(-100, 100);
    const meteor = this.physics.add.sprite(startX, -50, 'meteor');
    this.meteors.add(meteor); // Add to group first
    
    // Make meteor immune to bullets - disable physics body entirely
    meteor.setData('isMeteor', true);
    meteor.body.setEnable(false); // Disable physics collisions completely
    
    // Calculate velocity to hit target area
    const angle = Phaser.Math.Angle.Between(startX, -50, targetX, targetY);
    const velocityX = Math.cos(angle) * WEAPON_DROP_SYSTEM.delivery.meteorSpeed;
    const velocityY = Math.sin(angle) * WEAPON_DROP_SYSTEM.delivery.meteorSpeed;
    meteor.setVelocity(velocityX, velocityY);
    meteor.setRotation(angle + Math.PI / 2); // Point meteor in direction of travel
    
    meteor.setData('targetX', targetX);
    meteor.setData('targetY', targetY);
    meteor.setData('rarity', rarity);

    console.log(`Meteor spawned at ${startX}, -50 with velocity ${velocityX}, ${velocityY}`);

    // Create meteor trail effect
    this.createMeteorTrail(meteor);
    
    // When meteor hits ground, create weapon drop
    const impactTime = Math.abs((targetY + 50) / velocityY) * 1000;
    this.time.delayedCall(impactTime, () => {
      if (meteor && meteor.active && meteor.scene) {
        console.log(`Meteor impact! Creating weapon crate at ${meteor.x}, ${meteor.y}`);
        this.createMeteorImpact(meteor.x, meteor.y, rarity);
        meteor.destroy();
      } else {
        console.log('Meteor timer fired but meteor was already destroyed');
      }
    });
  }

  createMeteorTrail(meteor: Phaser.Physics.Arcade.Sprite) {
    // Create trailing particles
    const trailTimer = this.time.addEvent({
      delay: 50,
      callback: () => {
        if (meteor && meteor.active && meteor.scene) {
          try {
            const trail = this.add.sprite(meteor.x, meteor.y, 'meteor_trail');
            trail.setAlpha(0.8);
            trail.setScale(Phaser.Math.FloatBetween(0.5, 1.0));
            this.meteorTrails.add(trail);
            
            // Fade out trail particle
            this.tweens.add({
              targets: trail,
              alpha: 0,
              scale: 0.2,
              duration: 500,
              onComplete: () => {
                if (trail && trail.scene) {
                  trail.destroy();
                }
              }
            });
          } catch (error) {
            console.error('Error creating meteor trail:', error);
            trailTimer.destroy();
          }
        } else {
          trailTimer.destroy();
        }
      },
      loop: true
    });
  }

  createMeteorImpact(x: number, y: number, rarity: string) {
    // Create explosion effect at meteor impact point
    this.createExplosion(x, y);
    
    // Create weapon crate at PLAYER ground level (not impact site)
    const dimensions = getGameDimensions();
    const playerGroundY = dimensions.height - 60; // Same level as player

    // Theme-aware weapon crate texture selection
    const currentTheme = themeManager.getCurrentTheme();
    let crateTexture = `weapon_crate_${rarity}`; // Default classic crate

    if (currentTheme.name !== 'classic') {
      // Map rarity to generic themed weapon assets
      const themedWeaponMap = {
        'common': 'weapon_common',
        'uncommon': 'weapon_uncommon',
        'rare': 'weapon_rare',
        'legendary': 'weapon_legendary'
      };

      const brightonAsset = themedWeaponMap[rarity as keyof typeof themedWeaponMap];
      if (brightonAsset && this.textures.exists(brightonAsset)) {
        crateTexture = brightonAsset;
      }
    }

    const crate = this.physics.add.sprite(x, playerGroundY, crateTexture);
    this.weaponDrops.add(crate);
    crate.setData('rarity', rarity);
    crate.setData('spawnTime', this.time.now);
    crate.setData('weaponType', this.getRandomWeaponOfRarity(rarity));
    
    // Very small bounce from impact (much gentler)
    crate.setVelocity(Phaser.Math.Between(-30, 30), -20);
    crate.setBounce(0.05); // Minimal bounce
    crate.setCollideWorldBounds(true);
    crate.setDrag(150); // High drag to settle quickly
    
    console.log(`Meteor impact created ${crateTexture} crate at PLAYER LEVEL: ${x}, ${playerGroundY}`);
  }

  getRandomWeaponOfRarity(rarity: string): WeaponDefinition | null {
    return WEAPON_SYSTEM.getRandomWeaponOfRarity(rarity);
  }

  createWeaponDropFlash(crate: Phaser.Physics.Arcade.Sprite, rarity: string) {
    // Create a bright flash effect when weapon drops appear
    const rarityColors = {
      'common': 0x00ff00,      // Green
      'uncommon': 0x0088ff,    // Blue
      'rare': 0x8800ff,        // Purple
      'legendary': 0xffdd00    // Gold
    };

    const flashColor = rarityColors[rarity as keyof typeof rarityColors] || 0xffffff;

    // Create expanding ring flash
    const flash = this.add.circle(crate.x, crate.y, 10, flashColor, 0.8);

    this.tweens.add({
      targets: flash,
      radius: 50,
      alpha: 0,
      duration: 600,
      ease: 'Power2.easeOut',
      onComplete: () => flash.destroy()
    });

    // Make the crate itself flash briefly
    this.tweens.add({
      targets: crate,
      alpha: { from: 1, to: 0.3 },
      duration: 150,
      yoyo: true,
      repeat: 3, // Flash 4 times total
      ease: 'Power1.easeInOut'
    });

    // Scale bounce effect
    crate.setScale(1.0);
    this.tweens.add({
      targets: crate,
      scale: { from: 0.5, to: 1.0 },
      duration: 400,
      ease: 'Back.easeOut'
    });
  }

  collectWeaponDrop(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, weaponDrop: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const drop = weaponDrop as Phaser.Physics.Arcade.Sprite;
    const weaponDef = drop.getData('weaponType') as WeaponDefinition;
    const rarity = drop.getData('rarity');

    console.log(`🎁 WEAPON COLLECTED! ${rarity} weapon: ${weaponDef?.name || 'Unknown'} at position ${drop.x}, ${drop.y}`);

    // Play weapon pickup sound
    try {
      getAudioManager().weaponPickup();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Clean up parachute if it exists
    const parachute = drop.getData('parachute');
    const parachuteTimer = drop.getData('parachuteTimer');
    
    if (parachute && parachute.active) {
      console.log('Cleaning up parachute after crate collection');
      parachute.destroy();
    }
    
    if (parachuteTimer) {
      parachuteTimer.destroy();
    }
    
    // Create context-specific particles for weapon collection
    this.createWeaponCollectionParticles(drop, weaponDef);

    // Create power-up collection effect
    this.createPowerUpEffect(drop.x, drop.y, rarity);
    
    // Apply weapon effect using new system
    if (weaponDef) {
      this.applyWeaponEffect(weaponDef, rarity);
    }

    this.player.setAlpha(1);
    this.player.setVisible(true);
    this.player.setDepth(1000);

    drop.destroy();
  }

  applyWeaponEffect(weaponDef: WeaponDefinition, rarity: string) {
    // Show weapon collected message
    const dimensions = getGameDimensions();
    const message = this.add.text(dimensions.width / 2, dimensions.height / 2 - 100, 
      `${weaponDef.name.toUpperCase()}`, {
      fontSize: '24px',
      color: this.getWeaponColor(rarity),
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5);

    // Glow effect is now handled by individual weapon activation methods

    // Fade out message (longer duration)
    this.tweens.add({
      targets: message,
      alpha: 0,
      y: message.y - 50,
      duration: 4000, // Increased from 2000ms to 4000ms
      delay: 1000, // Add 1 second delay before fading
      onComplete: () => message.destroy()
    });

    // Determine which slot this weapon belongs to and activate it
    this.assignWeaponToSlot(weaponDef);
  }

  getWeaponColor(rarity: string): string {
    switch(rarity) {
      case 'common': return '#00ff00';
      case 'uncommon': return '#0088ff';
      case 'rare': return '#8800ff';
      case 'legendary': return '#ffdd00';
      default: return '#ffffff';
    }
  }

  getWeaponColorHex(rarity: string): number {
    switch(rarity) {
      case 'common': return 0x00ff00;
      case 'uncommon': return 0x0088ff;
      case 'rare': return 0x8800ff;
      case 'legendary': return 0xffdd00;
      default: return 0xffffff;
    }
  }

  createPowerUpEffect(x: number, y: number, rarity: string) {
    const color = this.getWeaponColorHex(rarity);
    
    // 1. Bright flash at pickup location
    const flash = this.add.circle(x, y, 30, color, 0.8);
    this.tweens.add({
      targets: flash,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy()
    });

    // 2. Sparkle particles radiating outward
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const sparkle = this.add.circle(x, y, 3, color);
      
      const targetX = x + Math.cos(angle) * 60;
      const targetY = y + Math.sin(angle) * 60;
      
      this.tweens.add({
        targets: sparkle,
        x: targetX,
        y: targetY,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: 600,
        ease: 'Power2',
        onComplete: () => sparkle.destroy()
      });
    }

    // 3. Rising energy particles
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 100, () => {
        const particle = this.add.circle(
          x + Phaser.Math.Between(-15, 15), 
          y, 
          Phaser.Math.Between(2, 4), 
          color
        );
        
        this.tweens.add({
          targets: particle,
          y: y - 80,
          alpha: 0,
          scaleX: 0.1,
          scaleY: 0.1,
          duration: 800,
          ease: 'Power1',
          onComplete: () => particle.destroy()
        });
      });
    }

    // 4. Pulsing ring effect
    const ring = this.add.graphics();
    ring.lineStyle(3, color, 0.8);
    ring.strokeCircle(x, y, 20);
    
    this.tweens.add({
      targets: ring,
      scaleX: 2.5,
      scaleY: 2.5,
      alpha: 0,
      duration: 500,
      ease: 'Power2',
      onComplete: () => ring.destroy()
    });

    // 5. Screen flash for legendary items (much gentler)
    if (rarity === 'legendary') {
      const screenFlash = this.add.rectangle(
        this.cameras.main.centerX, 
        this.cameras.main.centerY, 
        this.cameras.main.width, 
        this.cameras.main.height, 
        color, 
        0.1  // Much lighter flash (was 0.3)
      );
      screenFlash.setScrollFactor(0); // Stay fixed to camera
      screenFlash.setDepth(-1); // Always behind player
      
      this.tweens.add({
        targets: screenFlash,
        alpha: 0,
        duration: 100,  // Much faster (was 200)
        onComplete: () => screenFlash.destroy()
      });
      // Debug: forcibly reset player visibility/alpha after flash
      this.time.delayedCall(120, () => {
        this.player.setAlpha(1);
        this.player.setVisible(true);
        console.log('DEBUG: Player forcibly reset to visible/alpha=1 after legendary flash. Current alpha:', this.player.alpha, 'visible:', this.player.visible);
      });
    }

    console.log(`✨ Created power-up effect for ${rarity} weapon at ${x}, ${y}`);
  }

  assignWeaponToSlot(weaponDef: WeaponDefinition) {
    const weaponId = weaponDef.id;
    
    // Define weapon categories
    const primaryWeapons = ['fullAuto', 'burst', 'spread', 'piercing', 'homing'];
    const secondaryWeapons = ['lightningChain', 'nuke', 'teleportStrike', 'timeFreeze', 'barrierRegen'];
    const shieldWeapons = ['energyShield', 'reflectShield', 'phaseShield'];
    const utilityWeapons = ['']; // Empty now - moved timeFreeze and barrierRegen to secondary
    
    if (primaryWeapons.includes(weaponId)) {
      this.activatePrimaryWeapon(weaponId, weaponDef);
    } else if (secondaryWeapons.includes(weaponId)) {
      this.activateSecondaryWeapon(weaponId, weaponDef);
    } else if (shieldWeapons.includes(weaponId)) {
      this.activateShieldWeapon(weaponId, weaponDef);
    } else if (utilityWeapons.includes(weaponId)) {
      this.activateUtilityWeapon(weaponId, weaponDef);
    } else {
      console.warn(`⚠️ Unknown weapon category for ${weaponId}`);
    }
  }

  activatePrimaryWeapon(weaponId: string, weaponDef: WeaponDefinition) {
    // Clear existing primary weapon and glow completely
    if (this.primaryTimer) {
      this.primaryTimer.remove(false);
      this.primaryTimer = null;
    }
    if (this.primaryGlow) {
      this.primaryGlow.destroy();
      this.primaryGlow = undefined;
    }
    
    this.primaryWeapon = weaponId;
    console.log(`🔥 PRIMARY: ${weaponDef.name} activated for ${weaponDef.duration/1000}s`);

    // Play weapon activation sound
    try {
      getAudioManager().weaponActivate();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Create quick pickup flash (1 second) instead of persistent glow
    this.createWeaponPickupFlash(weaponDef.barColor, 'primary');
    
    // Set timer to clear primary weapon
    this.primaryTimer = this.time.delayedCall(weaponDef.duration, () => {
      this.primaryWeapon = null;
      this.primaryTimer = null;
      console.log(`🔥 PRIMARY: ${weaponDef.name} expired`);
    });
  }

  activateSecondaryWeapon(weaponId: string, weaponDef: WeaponDefinition) {
    // Clear existing secondary weapon and glow completely
    if (this.secondaryTimer) {
      this.secondaryTimer.remove(false);
      this.secondaryTimer = null;
    }
    if (this.secondaryGlow) {
      this.secondaryGlow.destroy();
      this.secondaryGlow = undefined;
    }
    
    this.secondaryWeapon = weaponId;
    
    // Set charges based on weapon
    if (weaponId === 'lightningChain') {
      this.lightningChainCharges = weaponDef.charges || 3;
    } else if (weaponId === 'nuke') {
      this.nukeCharges = weaponDef.charges || 2;
    } else if (weaponId === 'teleportStrike') {
      this.teleportStrikeCharges = weaponDef.charges || 4;
    } else if (weaponId === 'timeFreeze') {
      this.timeFreezeCharges = weaponDef.charges || 1;
    } else if (weaponId === 'barrierRegen') {
      this.barrierRegenCharges = weaponDef.charges || 1;
    }
    
    console.log(`⚡ SECONDARY: ${weaponDef.name} activated with ${weaponDef.charges} charges`);

    // Play weapon activation sound
    try {
      getAudioManager().weaponActivate();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Create quick pickup flash (1 second) instead of persistent glow
    this.createWeaponPickupFlash(weaponDef.barColor, 'secondary');
  }

  activateShieldWeapon(weaponId: string, weaponDef: WeaponDefinition) {
    // Clear existing shield and glow completely
    if (this.shieldTimer) {
      this.shieldTimer.remove(false);
      this.shieldTimer = null;
    }
    if (this.shieldGlow) {
      this.shieldGlow.destroy();
      this.shieldGlow = undefined;
    }
    
    // Clear any existing shield effects
    this.player.setAlpha(1);
    this.player.clearTint();
    this.clearShieldProgressBar();
    
    this.activeShield = weaponId;
    console.log(`🛡️ SHIELD: ${weaponDef.name} activated for ${weaponDef.duration/1000}s`);

    // Play weapon activation sound
    try {
      getAudioManager().weaponActivate();
    } catch (e) {
      // Audio manager not ready yet - ignore
    }
    
    // Apply visual effects based on shield type
    if (weaponId === 'phaseShield') {
      this.player.setAlpha(0.6);
      this.player.setTint(0x4400ff);
      this.tweens.add({
        targets: this.player,
        alpha: { from: 0.4, to: 0.8 },
        duration: 200,
        yoyo: true,
        repeat: Math.floor(weaponDef.duration / 400) - 1,
        ease: 'Sine.easeInOut'
      });
    } else if (weaponId === 'reflectShield') {
      this.player.setTint(0x88ff00);
    } else if (weaponId === 'energyShield') {
      // Add blue tint and pulsing effect for energy shield
      this.player.setTint(0x00ccff);
      this.tweens.add({
        targets: this.player,
        alpha: { from: 0.8, to: 1.0 },
        duration: 300,
        yoyo: true,
        repeat: Math.floor(weaponDef.duration / 600) - 1,
        ease: 'Sine.easeInOut'
      });
    }
    
    // Create glow for shield (different offset)
    this.createWeaponGlow(weaponDef.barColor, weaponDef.duration, 'shield');
    
    // Set timer to clear shield
    this.shieldTimer = this.time.delayedCall(weaponDef.duration, () => {
      this.activeShield = null;

      // Stop any running tweens on the player
      this.tweens.killTweensOf(this.player);

      // Reset player appearance
      this.player.setAlpha(1);
      this.player.clearTint();

      // Clear shield effects
      this.clearWeaponGlow('shield');
      this.clearShieldProgressBar();
      this.shieldTimer = null;
      console.log(`🛡️ SHIELD: ${weaponDef.name} expired`);
    });
  }

  activateUtilityWeapon(weaponId: string, weaponDef: WeaponDefinition) {
    console.log(`⚡ UTILITY WEAPON: ${weaponDef.name} - Activating instantly!`);
    
    // Show instant activation message
    const message = this.add.text(this.player.x, this.player.y - 60, `${weaponDef.name.toUpperCase()} ACTIVATED!`, {
      fontSize: '18px',
      color: '#ffdd00',
      fontFamily: 'monospace',
      align: 'center',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    // Fade out message
    this.tweens.add({
      targets: message,
      alpha: 0,
      y: message.y - 40,
      duration: 2000,
      onComplete: () => message.destroy()
    });
    
    if (weaponId === 'barrierRegen') {
      this.activateBarrierRegenPowerUp();
    } else if (weaponId === 'timeFreeze') {
      this.activateTimeFreezePowerUp();
    }
  }

  activateFullAutoPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const fullAutoDef = WEAPON_SYSTEM.getWeaponById('fullAuto');
    if (fullAutoDef) {
      this.activatePrimaryWeapon('fullAuto', fullAutoDef);
    }
  }

activateLightningChainPowerUp() {
  // This method is now obsolete - redirecting to new weapon slot system
  const lightningDef = WEAPON_SYSTEM.getWeaponById('lightningChain');
  if (lightningDef) {
    this.activateSecondaryWeapon('lightningChain', lightningDef);
  }
}

activateBurstPowerUp() {
  // This method is now obsolete - burst is handled by the new weapon slot system
  // Keeping for legacy dev hotkeys, but redirecting to new system
  const burstDef = WEAPON_SYSTEM.getWeaponById('burst');
  if (burstDef) {
    this.activatePrimaryWeapon('burst', burstDef);
  }
}

activateNukePowerUp() {
  // This method is now obsolete - redirecting to new weapon slot system
  const nukeDef = WEAPON_SYSTEM.getWeaponById('nuke');
  if (nukeDef) {
    this.activateSecondaryWeapon('nuke', nukeDef);
  }
}

triggerBurstFire() {
  if (this.currentPower < 20) return; // Need enough power for 3-shot burst
  
  // Fire 3 normal bullets with slight delay (avoid recursion)
  this.fireNormalBullet();
  this.time.delayedCall(100, () => this.fireNormalBullet());
  this.time.delayedCall(200, () => this.fireNormalBullet());
  
  this.currentPower -= 20;
  this.lastFireTime = this.time.now;
  this.updatePowerBar();
}

fireNormalBullet() {
  // Play shooting sound
  try {
    getAudioManager().playerShoot();
  } catch (e) {
    // Audio manager not ready yet - ignore
  }

  // Fire a normal bullet without weapon effects
  const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
  this.bullets.add(bullet);
  bullet.setVelocityY(-CONFIG.BULLET_SPEED);
  bullet.body.setSize(4, 10);
}

triggerNuke() {
  // Fire a nuke missile from player
  const nukeMissile = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
  nukeMissile.setTint(0xff4400); // Orange/red nuke missile
  nukeMissile.setScale(2); // Make it bigger
  nukeMissile.setData('isNukeMissile', true); // Mark as special
  this.bullets.add(nukeMissile);
  nukeMissile.setVelocityY(-CONFIG.BULLET_SPEED * 0.8); // Slightly slower
  nukeMissile.body.setSize(4, 10);
}

detonateNuke(x: number, y: number) {
  // Create massive explosion effect at detonation point
  const nukeFlash = this.add.circle(x, y, 300, 0xffff00, 0.8);
  this.tweens.add({
    targets: nukeFlash,
    scaleX: 3,
    scaleY: 3,
    alpha: 0,
    duration: 500,
    onComplete: () => nukeFlash.destroy()
  });
  
  // Screen shake
  this.cameras.main.shake(300, 0.02);
  
  // Destroy all aliens within blast radius (or all if near top)
  const aliens = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
  const blastRadius = y < 100 ? 9999 : 200; // Full screen if near top, otherwise 200px radius
  
  aliens.forEach(alien => {
    const distance = Phaser.Math.Distance.Between(x, y, alien.x, alien.y);
    if (distance < blastRadius) {
      this.createExplosion(alien.x, alien.y);
      const points = alien.getData('points') || 10;
      this.score += points;
      alien.destroy();
    }
  });

  // Destroy UFOs within blast radius
  const ufos = this.ufos.children.entries as Phaser.Physics.Arcade.Sprite[];
  ufos.forEach(ufo => {
    const distance = Phaser.Math.Distance.Between(x, y, ufo.x, ufo.y);
    if (distance < blastRadius) {
      this.createExplosion(ufo.x, ufo.y);
      this.score += 500; // UFO bonus points
      ufo.destroy();
    }
  });

  // Destroy flying characters within blast radius
  const flyingChars = this.flyingCharacters.children.entries as Phaser.Physics.Arcade.Sprite[];
  flyingChars.forEach(char => {
    const distance = Phaser.Math.Distance.Between(x, y, char.x, char.y);
    if (distance < blastRadius) {
      this.createExplosion(char.x, char.y);
      this.score += 100; // Flying character bonus points
      // Trigger weapon drop since flying characters always drop weapons
      this.triggerFlyingCharacterWeaponDrop(char.x, char.y);
      char.destroy();
    }
  });

  // Damage barriers within blast radius
  const barriers = this.barriers.children.entries as Phaser.Physics.Arcade.Sprite[];
  barriers.forEach(barrier => {
    const distance = Phaser.Math.Distance.Between(x, y, barrier.x, barrier.y);
    if (distance < blastRadius && Math.random() < 0.7) {
      barrier.destroy();
    }
  });
  
  this.scoreText.setText(`Score: ${this.score}`);
}

triggerLightningChain() {
  // Fire a lightning bullet from player
  const lightningBullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
  lightningBullet.setTint(0x00ffff); // Cyan lightning bullet
  lightningBullet.setScale(1.2); // Make it slightly bigger
  lightningBullet.setData('isLightningBullet', true); // Mark as special
  this.bullets.add(lightningBullet);
  lightningBullet.setVelocityY(-CONFIG.BULLET_SPEED);
  lightningBullet.body.setSize(4, 10);
}

  createLightningChain(startAlien: Phaser.Physics.Arcade.Sprite, allAliens: Phaser.Physics.Arcade.Sprite[], jumpCount: number, maxJumps: number) {
    if (jumpCount >= maxJumps || !startAlien.active) return;
    
    // Damage this alien
    this.createExplosion(startAlien.x, startAlien.y);
    const points = startAlien.getData('points') || 10;
    this.score += Math.floor(points * Math.pow(0.75, jumpCount)); // Reduced damage per jump
    this.scoreText.setText(`Score: ${this.score}`);
    startAlien.destroy();
    
    // Find next closest alien within range
    const remainingAliens = allAliens.filter(alien => alien.active && alien !== startAlien);
    if (remainingAliens.length === 0) return;
    
    let nextAlien: Phaser.Physics.Arcade.Sprite | null = null;
    let closestDistance = 150; // Max chain range
    
    remainingAliens.forEach(alien => {
      const distance = Phaser.Math.Distance.Between(startAlien.x, startAlien.y, alien.x, alien.y);
      if (distance < closestDistance) {
        closestDistance = distance;
        nextAlien = alien as Phaser.Physics.Arcade.Sprite ;
      }
    });
    
    if (nextAlien) {
      const realNextAlien = nextAlien as Phaser.Physics.Arcade.Sprite;
      // Draw zigzag lightning bolt between aliens
      const lightning = this.add.graphics();
      lightning.lineStyle(4, 0x00ffff, 1);
      lightning.beginPath();
      
      // Create zigzag path
      const startX = startAlien.x;
      const startY = startAlien.y;
      const endX = realNextAlien.x;
      const endY = realNextAlien.y;
      
      const segments = 6; // Number of zigzag segments
      lightning.moveTo(startX, startY);
      
      for (let i = 1; i < segments; i++) {
        const progress = i / segments;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;
        
        // Add random zigzag offset
        const zigzagX = x + (Math.random() - 0.5) * 30;
        const zigzagY = y + (Math.random() - 0.5) * 20;
        
        lightning.lineTo(zigzagX, zigzagY);
      }
      
      lightning.lineTo(endX, endY);
      lightning.strokePath();
      
      // Add crackling effect
      this.tweens.add({
        targets: lightning,
        alpha: { from: 1, to: 0.3 },
        yoyo: true,
        duration: 50,
        repeat: 3,
        onComplete: () => lightning.destroy()
      });
      
      // Continue chain after short delay
      this.time.delayedCall(100, () => {
        this.createLightningChain(realNextAlien, allAliens, jumpCount + 1, maxJumps);
      });
    }
  }
  private PRIMARY_BAR_X = 436;
  // SECONDARY_BAR_X is calculated locally in updateWeaponUI()
  private BAR_WIDTH = 200; // Match power bar width
  private BAR_HEIGHT = 12;

  createWeaponUI() {
    const dimensions = getGameDimensions();

    // Positioning constants - match updateWeaponUI logic
    let PRIMARY_LABEL_X, PRIMARY_BAR_X, SECONDARY_LABEL_X, SECONDARY_BAR_X;
    let PRIMARY_BAR_Y, SECONDARY_BAR_Y;

    if (dimensions.isPortrait) {
      // Portrait mode: stacked vertically below power bar
      PRIMARY_LABEL_X = 16;  // Left margin
      PRIMARY_BAR_X = 16;
      SECONDARY_LABEL_X = 16; // Same X as primary
      SECONDARY_BAR_X = 16;
      PRIMARY_BAR_Y = dimensions.height - 320; // Below power bar
      SECONDARY_BAR_Y = dimensions.height - 280; // Below primary bar
    } else {
      // Landscape mode: keep on right side
      PRIMARY_LABEL_X = dimensions.width - 500;
      PRIMARY_BAR_X = dimensions.width - this.PRIMARY_BAR_X;
      SECONDARY_LABEL_X = dimensions.width - 262;
      SECONDARY_BAR_X = dimensions.width - 180;
      PRIMARY_BAR_Y = dimensions.height - 40;
      SECONDARY_BAR_Y = dimensions.height - 40;
    }
    
    // Primary weapon label (not stored as we don't update it)
    this.add.text(PRIMARY_LABEL_X, PRIMARY_BAR_Y - 20, 'PRIMARY WEAPON:', {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1000);
    
    this.primaryWeaponText = this.add.text(PRIMARY_BAR_X + 5, PRIMARY_BAR_Y - 1, 'NORMAL', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1001);
    
    this.primaryWeaponBarBg = this.add.graphics();
      this.primaryWeaponBarBg.fillStyle(0x333333, 1);
      this.primaryWeaponBarBg.fillRect(PRIMARY_BAR_X, PRIMARY_BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.primaryWeaponBarBg.lineStyle(2, 0x666666, 1);
    this.primaryWeaponBarBg.strokeRect(PRIMARY_BAR_X, PRIMARY_BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.primaryWeaponBarBg.setDepth(999);
    
    this.primaryWeaponBarFill = this.add.graphics();
    this.primaryWeaponBarFill.setDepth(999);
    
    // Secondary weapon label (not stored as we don't update it)
    this.add.text(SECONDARY_LABEL_X, SECONDARY_BAR_Y - 20, 'SECONDARY WEAPON:', {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1000);
    
    this.secondaryWeaponText = this.add.text(SECONDARY_BAR_X + 5, SECONDARY_BAR_Y - 1, 'NONE', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1001);
    
    this.secondaryWeaponBarBg = this.add.graphics();
    this.secondaryWeaponBarBg.fillStyle(0x333333, 1);
    this.secondaryWeaponBarBg.fillRect(SECONDARY_BAR_X, SECONDARY_BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.secondaryWeaponBarBg.lineStyle(2, 0x666666, 1);
    this.secondaryWeaponBarBg.strokeRect(SECONDARY_BAR_X, SECONDARY_BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.secondaryWeaponBarBg.setDepth(999);
    
    this.secondaryWeaponBarFill = this.add.graphics();
    this.secondaryWeaponBarFill.setDepth(999);

        // WEAPONS label removed - using individual labels now
  }

  updateWeaponUI() {
    if (!this.primaryWeaponBarFill || !this.primaryWeaponText) return;
    if (!this.secondaryWeaponBarFill || !this.secondaryWeaponText) return;
    
    const dimensions = getGameDimensions();
    
    // Bar sizing constants (same as createWeaponUI)
    const BAR_HEIGHT = this.BAR_HEIGHT;
    const BAR_WIDTH = this.BAR_WIDTH;

    // Positioning constants - move to left side in portrait mode for visibility
    let PRIMARY_BAR_X, SECONDARY_BAR_X, PRIMARY_BAR_Y, SECONDARY_BAR_Y;

    if (dimensions.isPortrait) {
      // Portrait mode: stacked vertically below power bar
      PRIMARY_BAR_X = 16;  // Left margin
      SECONDARY_BAR_X = 16; // Same X as primary
      PRIMARY_BAR_Y = dimensions.height - 320; // Below power bar
      SECONDARY_BAR_Y = dimensions.height - 280; // Below primary bar
    } else {
      // Landscape mode: keep on right side as before
      PRIMARY_BAR_X = dimensions.width - this.PRIMARY_BAR_X;
      SECONDARY_BAR_X = dimensions.width - 180;
      PRIMARY_BAR_Y = dimensions.height - 40; // Bottom as before
      SECONDARY_BAR_Y = dimensions.height - 40; // Bottom as before
    }
    
    // Clear previous fills
    this.primaryWeaponBarFill.clear();
    this.secondaryWeaponBarFill.clear();
    
    // Primary weapon
    if (this.primaryWeapon) {
      // Get weapon-specific colors from WEAPON_SYSTEM
      const weaponDef = WEAPON_SYSTEM.getWeaponById(this.primaryWeapon);
      const color = weaponDef ? weaponDef.barColor : 0x0088ff;
      const textColor = '#ffffff'; // White text for all weapons
      
      this.primaryWeaponText?.setText(this.primaryWeapon.toUpperCase());
      this.primaryWeaponText?.setColor(textColor); // Contrasting color for visibility
      
      if (this.primaryTimer) {
        const remaining = this.primaryTimer.getRemaining() || 0;
        const total = weaponDef ? weaponDef.duration : 10000;
        const progress = remaining / total;
        
        // Fill bar based on remaining time
        this.primaryWeaponBarFill.fillStyle(color, 1);
        this.primaryWeaponBarFill.fillRect(PRIMARY_BAR_X, PRIMARY_BAR_Y, BAR_WIDTH * progress, BAR_HEIGHT);
      }
    } else {
      // Normal weapon - show as grey
      this.primaryWeaponText?.setText('NORMAL');
      this.primaryWeaponText?.setColor('#ffffff'); // White for normal weapon
      this.primaryWeaponBarFill.fillStyle(0x666666, 0.5);
      this.primaryWeaponBarFill.fillRect(PRIMARY_BAR_X, PRIMARY_BAR_Y, BAR_WIDTH, BAR_HEIGHT);
    }
    
    // Secondary weapon (charge-based)
    if (this.secondaryWeapon) {
      const weaponDef = WEAPON_SYSTEM.getWeaponById(this.secondaryWeapon);

      // Get color with fallback for legendary weapons
      let color = weaponDef ? weaponDef.barColor : 0x00ffff;

      // Ensure specific weapons get the right color (fallback for any lookup issues)
      if (this.secondaryWeapon === 'timeFreeze') {
        color = 0xffdd00; // Legendary gold
      } else if (this.secondaryWeapon === 'barrierRegen') {
        color = 0x0088ff; // Uncommon blue
      }
      const textColor = '#ffffff';
      
      let charges = 0;
      let maxCharges = 1;
      
      if (this.secondaryWeapon === 'lightningChain') {
        charges = this.lightningChainCharges;
        maxCharges = weaponDef?.charges || 3;
      } else if (this.secondaryWeapon === 'nuke') {
        charges = this.nukeCharges;
        maxCharges = weaponDef?.charges || 2;
      } else if (this.secondaryWeapon === 'teleportStrike') {
        charges = this.teleportStrikeCharges;
        maxCharges = weaponDef?.charges || 4;
      } else if (this.secondaryWeapon === 'timeFreeze') {
        charges = this.timeFreezeCharges;
        maxCharges = weaponDef?.charges || 1;
      } else if (this.secondaryWeapon === 'barrierRegen') {
        charges = this.barrierRegenCharges;
        maxCharges = weaponDef?.charges || 1;
      }
      
      this.secondaryWeaponText?.setText(this.secondaryWeapon.toUpperCase());
      this.secondaryWeaponText?.setColor(textColor);
      
      // Draw chunks for each charge
      const chunkWidth = BAR_WIDTH / maxCharges;
      for (let i = 0; i < maxCharges; i++) {
        if (i < charges) {
          // Active charge
          this.secondaryWeaponBarFill.fillStyle(color, 1);
        } else {
          // Used charge
          this.secondaryWeaponBarFill.fillStyle(0x444444, 1);
        }
        
        const x = SECONDARY_BAR_X + (i * chunkWidth) + (i * 2); // Small gap between chunks
        this.secondaryWeaponBarFill.fillRect(x, SECONDARY_BAR_Y, chunkWidth - 2, BAR_HEIGHT);
      }
    } else {
      // No secondary weapon or shield
      this.secondaryWeaponText?.setText('NONE');
      this.secondaryWeaponText?.setColor('#ffffff'); // White for no weapon
      this.secondaryWeaponBarFill.fillStyle(0x333333, 0.5);
      this.secondaryWeaponBarFill.fillRect(SECONDARY_BAR_X, SECONDARY_BAR_Y, BAR_WIDTH, BAR_HEIGHT);
    }
  }

  updateShieldProgressBar() {
    if (!this.activeShield || !this.shieldTimer) {
      // No active shield - hide progress bar
      if (this.shieldProgressBar) {
        this.shieldProgressBar.setVisible(false);
      }
      return;
    }
    
    // Create progress bar if it doesn't exist
    if (!this.shieldProgressBar) {
      this.shieldProgressBar = this.add.graphics();
      this.shieldProgressBar.setDepth(this.player.depth + 1);
    }
    
    this.shieldProgressBar.setVisible(true);
    this.shieldProgressBar.clear();
    
    // Position closer under player (move player up slightly)
    const playerX = this.player.x;
    const playerY = this.player.y + 18; // Closer to player
    const barWidth = 32; // Match character width
    const barHeight = 2;
    
    // Get shield info
    const weaponDef = WEAPON_SYSTEM.getWeaponById(this.activeShield);
    const remaining = this.shieldTimer.getRemaining() || 0;
    const total = weaponDef ? weaponDef.duration : 10000;
    const progress = remaining / total;
    
    // Use slightly different colors for better visibility
    let color = 0x00ff88; // Default green
    if (weaponDef) {
      if (this.activeShield === 'energyShield') color = 0x00ccff; // Light blue
      else if (this.activeShield === 'reflectShield') color = 0xffdd00; // Gold
      else if (this.activeShield === 'phaseShield') color = 0xcc88ff; // Light purple
    }
    
    // Draw background
    this.shieldProgressBar.fillStyle(0x222222, 0.9);
    this.shieldProgressBar.fillRect(playerX - barWidth/2, playerY, barWidth, barHeight);
    
    // Draw progress
    this.shieldProgressBar.fillStyle(color, 1.0);
    this.shieldProgressBar.fillRect(playerX - barWidth/2, playerY, barWidth * progress, barHeight);
    
    // Move player up slightly when shield is active
    if (!this.player.getData('shieldOffset')) {
      this.player.y -= 3;
      this.player.setData('shieldOffset', true);
    }
  }

  clearShieldProgressBar() {
    if (this.shieldProgressBar) {
      this.shieldProgressBar.setVisible(false);
    }
    
    // Move player back down
    if (this.player.getData('shieldOffset')) {
      this.player.y += 3;
      this.player.setData('shieldOffset', false);
    }
  }

  updateDevWeaponUI() {
    const primary = this.devPrimaryWeapons[this.devPrimaryIndex];
    const secondary = this.devSecondaryWeapons[this.devSecondaryIndex];
    const shield = this.devShieldWeapons[this.devShieldIndex];
    /*
    this.devWeaponUI?.setText(
      `DEV PRIMARY: ${primary} (Q/E to cycle, 1 to equip)\n` +
      `DEV SECONDARY: ${secondary} (Z/C to cycle, 2 to equip)\n` +
      `DEV SHIELD: ${shield} (A/D to cycle, 3 to equip)\n` +
      `Use X to trigger secondary weapons after equipping`
    );
    */
  }

  createWeaponPickupFlash(color: number, slot: 'primary' | 'secondary') {
    // Create temporary flash effect for weapon pickup
    const flash = this.add.graphics();
    flash.fillStyle(color, 0.6);
    
    // Different sizes for different slots
    const radius = slot === 'primary' ? 45 : 35;
    
    flash.fillCircle(0, 0, radius);
    flash.x = this.player.x;
    flash.y = this.player.y;
    flash.setDepth(this.player.depth - 1);
    
    // Quick flash animation (1 second total)
    this.tweens.add({
      targets: flash,
      scaleX: { from: 0.5, to: 1.5 },
      scaleY: { from: 0.5, to: 1.5 },
      alpha: { from: 0.8, to: 0 },
      duration: 1000,
      ease: 'Power2.easeOut',
      onComplete: () => flash.destroy()
    });
  }

  createWeaponGlow(color: number, _duration: number, slot: 'primary' | 'secondary' | 'shield') {
    // Remove existing glow for this slot
    this.clearWeaponGlow(slot);

    // Create persistent glow (only used for shields now)
    const glow = this.add.graphics();
    glow.fillStyle(color, 0.4);
    
    // Different sizes and positions for different slots
    let radius = 35;
    let offsetX = 0;
    let offsetY = 0;
    
    if (slot === 'primary') {
      radius = 42; // Largest, outer ring
      offsetX = 0;
      offsetY = 0;
      this.primaryGlow = glow;
    } else if (slot === 'secondary') {
      radius = 32; // Medium, middle ring
      offsetX = 0; // Centered on player
      offsetY = 0; // Centered on player
      this.secondaryGlow = glow;
    } else if (slot === 'shield') {
      radius = 48; // Largest, outermost ring
      offsetX = 0;
      offsetY = 0;
      this.shieldGlow = glow;
    }
    
    glow.fillCircle(offsetX, offsetY, radius);
    glow.setDepth(this.player.depth - 1);
    
    // Pulsing animation with different speeds for each slot
    const animSpeed = slot === 'shield' ? 1200 : (slot === 'secondary' ? 800 : 1000);
    this.tweens.add({
      targets: glow,
      scaleX: { from: 0.8, to: 1.2 },
      scaleY: { from: 0.8, to: 1.2 },
      alpha: { from: 0.3, to: 0.6 },
      duration: animSpeed,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  clearWeaponGlow(slot: 'primary' | 'secondary' | 'shield') {
    let glow: Phaser.GameObjects.Graphics | undefined;
    
    if (slot === 'primary') {
      glow = this.primaryGlow;
    } else if (slot === 'secondary') {
      glow = this.secondaryGlow;
    } else if (slot === 'shield') {
      glow = this.shieldGlow;
    }
    
    if (glow) {
      this.tweens.add({
        targets: glow,
        alpha: 0,
        scaleX: 0.5,
        scaleY: 0.5,
        duration: 500,
        onComplete: () => {
          if (glow) {
            glow.destroy();
            if (slot === 'primary') this.primaryGlow = undefined;
            else if (slot === 'secondary') this.secondaryGlow = undefined;
            else if (slot === 'shield') this.shieldGlow = undefined;
          }
        }
      });
    }
  }

  // === WEAPON ACTIVATION METHODS ===

  activateSpreadPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const spreadDef = WEAPON_SYSTEM.getWeaponById('spread');
    if (spreadDef) {
      this.activatePrimaryWeapon('spread', spreadDef);
    }
  }

  activatePiercingPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const piercingDef = WEAPON_SYSTEM.getWeaponById('piercing');
    if (piercingDef) {
      this.activatePrimaryWeapon('piercing', piercingDef);
    }
  }

  activateHomingPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const homingDef = WEAPON_SYSTEM.getWeaponById('homing');
    if (homingDef) {
      this.activatePrimaryWeapon('homing', homingDef);
    }
  }

  activateTeleportStrikePowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const teleportDef = WEAPON_SYSTEM.getWeaponById('teleportStrike');
    if (teleportDef) {
      this.activateSecondaryWeapon('teleportStrike', teleportDef);
    }
  }

  activateEnergyShieldPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const energyDef = WEAPON_SYSTEM.getWeaponById('energyShield');
    if (energyDef) {
      this.activateShieldWeapon('energyShield', energyDef);
    }
  }

  activateReflectShieldPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const reflectDef = WEAPON_SYSTEM.getWeaponById('reflectShield');
    if (reflectDef) {
      this.activateShieldWeapon('reflectShield', reflectDef);
    }
  }

  activatePhaseShieldPowerUp() {
    // This method is now obsolete - redirecting to new weapon slot system
    const phaseDef = WEAPON_SYSTEM.getWeaponById('phaseShield');
    if (phaseDef) {
      this.activateShieldWeapon('phaseShield', phaseDef);
    }
  }

  activateBarrierRegenPowerUp() {
    // Instant effect - regenerate all barriers
    this.regenerateBarriers();
    console.log('🔧 All barriers repaired!');
    
    // Visual feedback for instant effect
    this.cameras.main.flash(300, 0, 255, 0); // Green flash
    
    // Show repair sparks on all barrier areas
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierWidth = 80;
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 200;

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing)) + barrierWidth / 2;
      
      // Create repair sparks
      for (let j = 0; j < 5; j++) {
        const spark = this.add.circle(
          barrierX + Phaser.Math.Between(-40, 40),
          barrierY + Phaser.Math.Between(0, 60),
          2,
          0x00ff88
        );
        
        this.tweens.add({
          targets: spark,
          y: spark.y - 50,
          alpha: 0,
          duration: 800,
          delay: j * 100,
          onComplete: () => spark.destroy()
        });
      }
    }
  }

  triggerTeleportStrike() {
    // Teleport Strike: Instantly hit the nearest enemy (any type)
    const allEnemies = this.getAllEnemies();
    const activeEnemies = allEnemies.filter(enemy => enemy.active);

    if (activeEnemies.length === 0) return;
    
    // Find nearest enemy to player
    let nearestEnemy = activeEnemies[0];
    let nearestDistance = Phaser.Math.Distance.Between(this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y);
    
    activeEnemies.forEach(enemy => {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestEnemy = enemy;
      }
    });

    // Create teleport effect
    this.createExplosion(nearestEnemy.x, nearestEnemy.y);

    // Handle different enemy types and their destruction
    const points = this.getEnemyPoints(nearestEnemy);
    this.score += points * 2; // Double points for teleport strike
    this.scoreText.setText(`Score: ${this.score}`);

    // Trigger weapon drop if it's a flying character
    if (this.flyingCharacters.children.entries.includes(nearestEnemy)) {
      this.triggerFlyingCharacterWeaponDrop(nearestEnemy.x, nearestEnemy.y);
    }

    nearestEnemy.destroy();
    
    console.log('⚡ Teleport Strike hit!');
  }

  activateTimeFreezePowerUp() {
    // Time Freeze is now a secondary weapon - manual activation
    console.log('⏰ Time Freeze activated! All enemies frozen for 3 seconds.');
    
    // Set freeze flag
    this.timeFreezeActive = true;
    
    // Screen flash effect
    const dimensions = getGameDimensions();
    const flash = this.add.rectangle(dimensions.width / 2, dimensions.height / 2, dimensions.width, dimensions.height, 0x88ccff, 0.3);
    flash.setDepth(999);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy()
    });
    
    // Freeze all enemies and store their physics state
    const allEnemies = this.getAllEnemies();
    allEnemies.forEach((enemy) => {
      if (enemy.body) {
        enemy.setData('originalVelocityX', enemy.body.velocity.x);
        enemy.setData('originalVelocityY', enemy.body.velocity.y);
        enemy.setData('originalAccelerationX', enemy.body.acceleration?.x || 0);
        enemy.setData('originalAccelerationY', enemy.body.acceleration?.y || 0);
        enemy.body.setVelocity(0, 0);
        enemy.body.setAcceleration(0, 0);
      }
      enemy.setTint(0x88ccff); // Blue tint to show frozen
    });
    
    // Freeze alien bullets
    this.alienBullets.children.entries.forEach((bullet) => {
      const b = bullet as Phaser.Physics.Arcade.Sprite;
      b.setData('originalVelocityX', b.body?.velocity.x || 0);
      b.setData('originalVelocityY', b.body?.velocity.y || 0);
      b.setVelocity(0, 0);
      b.setTint(0x88ccff);
    });
    
    // Unfreeze after 3 seconds
    this.time.delayedCall(5000, () => {
      this.timeFreezeActive = false;
      
      // Unfreeze all enemies
      const allEnemies = this.getAllEnemies();
      allEnemies.forEach((enemy) => {
        if (enemy.active && enemy.body) {
          const origX = enemy.getData('originalVelocityX') || 0;
          const origY = enemy.getData('originalVelocityY') || 0;
          const origAccelX = enemy.getData('originalAccelerationX') || 0;
          const origAccelY = enemy.getData('originalAccelerationY') || 0;
          enemy.body.velocity.set(origX, origY);
          enemy.body.acceleration?.set(origAccelX, origAccelY);
          enemy.clearTint();
        }
      });
      
      this.alienBullets.children.entries.forEach((bullet) => {
        const b = bullet as Phaser.Physics.Arcade.Sprite;
        if (b.active && b.body) {
          const origX = b.getData('originalVelocityX') || 0;
          const origY = b.getData('originalVelocityY') || 0;
          b.body.velocity.set(origX, origY);
          b.clearTint();
        }
      });
      
      console.log('⏰ Time Freeze ended - enemies unfrozen');
    });
  }

  regenerateBarriers() {
    // Destroy all existing barriers first
    this.barriers.clear(true, true);

    // Use the same logic as createBarriers() to regenerate with proper themed barriers
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierWidth = 120; // Updated to match new barrier asset size
    const barrierHeight = 80;
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 180;

    const currentTheme = themeManager.getCurrentTheme();

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing));

      // Try to use themed barrier assets first with theme-aware lookup
      const baseBarrierKey = `barrier${i + 1}_intact`;
      const barrierKey = themeManager.getCurrentAssetKey(baseBarrierKey);

      if (currentTheme.name !== 'classic') {
        // For themed modes, always create a single large barrier sprite
        let textureToUse = barrierKey;

        if (!this.textures.exists(barrierKey)) {
          // If the specific barrier doesn't exist, try to use any available barrier
          textureToUse = 'barrier_block'; // Will be overridden below if we find a themed one

          // Check if any other themed barrier textures exist we can reuse
          for (let j = 1; j <= 4; j++) {
            const altBarrierBase = `barrier${j}_intact`;
            const altBarrier = themeManager.getCurrentAssetKey(altBarrierBase);
            if (this.textures.exists(altBarrier)) {
              textureToUse = altBarrier;
              break;
            }
          }
        }

        const barrier = this.physics.add.sprite(barrierX + barrierWidth/2, barrierY + barrierHeight/2, textureToUse);
        barrier.body.setImmovable(true);
        barrier.setData('health', 1000); // Full health (10 hits x 100 damage each)
        barrier.setData('barrierIndex', i);
        this.barriers.add(barrier);

        console.log(`Regenerated themed barrier ${i + 1} with full health`);
      } else {
        // Classic theme: use small block barriers
        for (let row = 0; row < 8; row++) {
          for (let col = 0; col < 10; col++) {
            // Skip blocks to create arch shape
            if (row >= 5 && col >= 3 && col <= 6) continue; // Bottom arch opening
            if (row >= 6 && col >= 2 && col <= 7) continue; // Wider opening

            const blockX = barrierX + (col * 8);
            const blockY = barrierY + (row * 8);

            const block = this.physics.add.sprite(blockX, blockY, 'barrier_block');
            block.body.setImmovable(true);
            this.barriers.add(block);
          }
        }
      }
    }
  }

  // ===== VOLUME CONTROLS =====

  adjustSFXVolume(change: number) {
    try {
      const audioManager = getAudioManager();
      const currentConfig = audioManager.getConfig();
      const newVolume = Phaser.Math.Clamp(currentConfig.sfxVolume + change, 0, 1);
      audioManager.setSFXVolume(newVolume);

      // Show volume feedback
      this.showVolumeIndicator('SFX', newVolume);

      // Play test sound
      audioManager.playerShoot();
    } catch (e) {
      console.warn('AudioManager not available for SFX volume adjustment');
    }
  }

  adjustMusicVolume(change: number) {
    try {
      const audioManager = getAudioManager();
      const currentConfig = audioManager.getConfig();
      const newVolume = Phaser.Math.Clamp(currentConfig.musicVolume + change, 0, 1);
      audioManager.setMusicVolume(newVolume);

      // Show volume feedback
      this.showVolumeIndicator('Music', newVolume);
    } catch (e) {
      console.warn('AudioManager not available for music volume adjustment');
    }
  }

  toggleMute() {
    try {
      const audioManager = getAudioManager();
      const isEnabled = audioManager.toggleAudio();

      // Show mute status feedback
      this.showVolumeIndicator('Audio', isEnabled ? 1 : 0, isEnabled ? 'ON' : 'OFF');
    } catch (e) {
      console.warn('AudioManager not available for mute toggle');
    }
  }

  showVolumeIndicator(type: string, volume: number, customText?: string) {
    const dimensions = getGameDimensions();
    const volumeText = customText || `${Math.round(volume * 100)}%`;

    // Remove existing volume indicator
    const existingIndicator = this.children.getByName('volumeIndicator');
    if (existingIndicator) {
      existingIndicator.destroy();
    }

    // Create volume indicator text
    const indicator = this.add.text(
      dimensions.width / 2,
      dimensions.height / 2 - 100,
      `${type}: ${volumeText}`,
      {
        fontSize: '24px',
        color: '#ffffff',
        fontFamily: 'Arial',
        stroke: '#000000',
        strokeThickness: 4
      }
    );

    indicator.setOrigin(0.5);
    indicator.setDepth(10000);
    indicator.setName('volumeIndicator');

    // Fade out after 2 seconds
    this.tweens.add({
      targets: indicator,
      alpha: 0,
      duration: 2000,
      ease: 'Power2.easeOut',
      onComplete: () => indicator.destroy()
    });
  }
}
