import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getPlayerPosition, getInvaderFormation, getUIPositions } from '../orientation';
import { GAME_MECHANICS, GameMechanics, WEAPON_DROP_SYSTEM, WEAPON_SYSTEM, WeaponDefinition } from '../gameMechanics';

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private invaders!: Phaser.Physics.Arcade.Group;
  private bullets!: Phaser.Physics.Arcade.Group;
  private alienBullets!: Phaser.Physics.Arcade.Group;
  private barriers!: Phaser.Physics.Arcade.Group;
  private explosions!: Phaser.GameObjects.Group;
  private ufos!: Phaser.Physics.Arcade.Group;
  private ufoBombs!: Phaser.Physics.Arcade.Group;
  private shockwaves!: Phaser.GameObjects.Group;
  
  // Weapon drop system
  private weaponDrops!: Phaser.Physics.Arcade.Group;
  private supplyPlanes!: Phaser.Physics.Arcade.Group;
  private parachutes!: Phaser.Physics.Arcade.Group;
  private meteors!: Phaser.Physics.Arcade.Group;
  private meteorTrails!: Phaser.GameObjects.Group;
  
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private fireKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private ufoKey!: Phaser.Input.Keyboard.Key; // Debug UFO spawn
  private cutsceneKey!: Phaser.Input.Keyboard.Key; // Debug cutscene
  private reduceAliensKey!: Phaser.Input.Keyboard.Key; // Debug reduce aliens
  private weaponDropKey!: Phaser.Input.Keyboard.Key; // Debug weapon drop
  private secondaryFireKey!: Phaser.Input.Keyboard.Key; // X for secondary weapons
  // Shield abilities now use weapon slot system
  
  // Cutscene text elements
  private cutsceneWaveText?: Phaser.GameObjects.Text;
  private cutsceneReadyText?: Phaser.GameObjects.Text;
  
  // Mouse controls
  private mouseX = 0;
  private isMouseDown = false;

  private score = 0;
  private lives = GAME_MECHANICS.player.startingLives;
  private wave = 1;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  
  // UFO timing
  private lastUFOSpawn = 0;
  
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

  constructor() {
    super({ key: 'Game' });
  }

  create() {
    // Reset persistent state
    this.score = 0;
    this.lives = GAME_MECHANICS.player.startingLives;
    this.wave = 1;
    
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

    // Dev weapon UI
    if (this.devWeaponUI) this.devWeaponUI.destroy();
    this.devWeaponUI = this.add.text(16, 130, '', { fontSize: '16px', color: '#00bfff', fontFamily: 'monospace' }).setDepth(1000);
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
    this.input.keyboard!.on('keydown-C', () => {
      this.devSecondaryIndex = (this.devSecondaryIndex + 1) % this.devSecondaryWeapons.length;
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
    
    // Utility weapon cycling removed - weapons moved to secondary slot
    this.updateDevWeaponUI();

    const dimensions = getGameDimensions();
    const playerPos = getPlayerPosition(dimensions);

    // Create player
    this.player = this.physics.add.sprite(playerPos.x, playerPos.y, 'player');
    this.player.setCollideWorldBounds(true);

    // Create groups
    this.bullets = this.physics.add.group();
    this.alienBullets = this.physics.add.group();
    this.invaders = this.physics.add.group();
    this.barriers = this.physics.add.group();
    this.explosions = this.add.group();
    this.ufos = this.physics.add.group();
    this.ufoBombs = this.physics.add.group();
    this.shockwaves = this.add.group();
    
    // Weapon drop groups
    this.weaponDrops = this.physics.add.group();
    this.supplyPlanes = this.physics.add.group();
    this.parachutes = this.physics.add.group();
    this.meteors = this.physics.add.group();
    this.meteorTrails = this.add.group();

    // Create barriers (invaders will be created by the Wave 1 cutscene)
    this.createBarriers();

    // Setup input
    this.keys = this.input.keyboard!.createCursorKeys();
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.ufoKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.U); // U for UFO
    this.cutsceneKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.C); // C for Cutscene
    this.reduceAliensKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R); // R for Reduce aliens
    this.weaponDropKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W); // W for Weapon drop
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
    
    // Weapon drop collisions
    this.physics.add.overlap(this.player, this.weaponDrops, this.collectWeaponDrop as any, undefined, this);

    // Create UI
    this.createUI();
    
    // Create weapon UI
    this.createWeaponUI();

    // Show Wave 1 cutscene after a brief delay (don't increment wave counter)
    this.time.delayedCall(500, () => {
      this.showWaveCutscene(true); // Pass true to indicate this is the initial wave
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
        
        // Classic Space Invaders formation - different sprites per row
        let invaderType = 'invader_green_1';  // Default
        let animKey = 'invader_green_anim';
        let points = 10;
        
        if (row === 0) {
          invaderType = 'invader_green_1';  // Top row - green
          animKey = 'invader_green_anim';
          points = GAME_MECHANICS.wave.pointValues.green;
        } else if (row <= 2) {
          invaderType = 'invader_blue_1';   // Middle rows - blue
          animKey = 'invader_blue_anim';
          points = GAME_MECHANICS.wave.pointValues.blue;
        } else {
          invaderType = 'invader_purple_1'; // Bottom rows - purple
          animKey = 'invader_purple_anim';
          points = GAME_MECHANICS.wave.pointValues.purple;
        }
        
        const invader = this.physics.add.sprite(x, y, invaderType);
        // Start animation
        invader.play(animKey);
        
        // Initialize invader data properly
        invader.setData('direction', 1);
        invader.setData('canShoot', false); // Prevent immediate shooting
        invader.setData('points', points);
        invader.setData('type', invaderType);
        this.invaders.add(invader);
      }
    }
  }

  createBarriers() {
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierWidth = 80;
    // const barrierHeight = 60; // Unused for now
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 200;

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing));
      
      // Create barrier blocks in a classic arch shape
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

    // Debug controls hint (only show in dev)
    if (import.meta.env.DEV) {
      this.add.text(dimensions.width - 16, dimensions.height - 16, 'U=UFO, C=Cutscene, R=Reduce, W=Weapon', {
        fontSize: '12px',
        color: '#666666',
        fontFamily: 'monospace'
      }).setOrigin(1, 1);
    }
  }

  createPowerBar(dimensions: { width: number; height: number }) {
    const barWidth = 200;
    const barHeight = 12;
    const barX = 16;
    const barY = dimensions.height - 40; // Bottom left, above player area
    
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
    const barY = this.cameras.main.height - 40; // Match the position from createPowerBar
    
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

  update() {
    // Player movement (keyboard OR mouse)
    let moving = false;
    
    // Keyboard controls
    if (this.keys.left?.isDown) {
      this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
      moving = true;
    } else if (this.keys.right?.isDown) {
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

  // Firing (keyboard OR mouse if enabled) - but not during cutscenes
  if (!this.cutsceneActive && (Phaser.Input.Keyboard.JustDown(this.fireKey) || (CONFIG.MOUSE_CONTROLS && this.isMouseDown))) {
    if (this.activePowerUp === 'fullAuto') {
      // Full auto: handled by holding fire, see below
    } else if (this.activePowerUp === 'burst') {
      this.triggerBurstFire();
    } else {
      this.tryFireBullet();
      if (CONFIG.MOUSE_CONTROLS) {
        this.isMouseDown = false; // Prevent rapid fire from held mouse
      }
    }
  }
  // Full auto: continuous fire while held
  if (this.activePowerUp === 'fullAuto' && !this.cutsceneActive) {
    if ((this.fireKey.isDown || (CONFIG.MOUSE_CONTROLS && this.isMouseDown))) {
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

    // Alien shooting logic
    this.handleAlienShooting();

    // UFO spawning and management
    this.handleUFOs();
    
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

    // Debug UFO spawn
    if (Phaser.Input.Keyboard.JustDown(this.ufoKey)) {
      console.log('UFO spawn key pressed!');
      // Add visual feedback too
      this.add.text(400, 300, 'UFO SPAWNED!', {
        fontSize: '24px',
        color: '#ff0000',
        fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(1000);
      
      this.spawnUFO();
    }

    // Debug cutscene trigger
    if (Phaser.Input.Keyboard.JustDown(this.cutsceneKey)) {
      console.log('Cutscene key pressed!');
      this.showWaveCutscene();
    }

    // Debug weapon drop
    if (Phaser.Input.Keyboard.JustDown(this.weaponDropKey)) {
      console.log('Weapon drop key pressed!');
      console.log('Player position:', this.player.x, this.player.y);
      this.triggerWeaponDrop(this.player.x, this.player.y - 100);
    }

    // Debug reduce aliens to one (to test natural cutscene)
    if (Phaser.Input.Keyboard.JustDown(this.reduceAliensKey)) {
      console.log('Reducing aliens to one for cutscene testing...');
      const alienArray = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
      // Keep only the first alien, destroy the rest
      for (let i = 1; i < alienArray.length; i++) {
        alienArray[i].destroy();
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

  fireSpreadBullets() {
    // Fire 3 bullets in a spread pattern
    const angles = [-0.3, 0, 0.3]; // Radians for spread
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
      
      const direction = inv.getData('direction') || 1;
      inv.x += alienSpeed * direction;
      
      if (inv.x > dimensions.width - 50 || inv.x < 50) {
        inv.setData('direction', -direction);
        inv.y += GAME_MECHANICS.aliens.dropDistance;
      }
    });
  }

  hitInvader(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, invader: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const bulletSprite = bullet as Phaser.Physics.Arcade.Sprite;
    const inv = invader as Phaser.Physics.Arcade.Sprite;
    
    // Debug: Check if this is a reflected bullet
    if (bulletSprite.getData('isReflectedBullet')) {
      console.log('🔄 REFLECTED BULLET HIT ALIEN! Position:', bulletSprite.x, bulletSprite.y);
    }
    
    // Check if this is a lightning bullet
    if (bulletSprite.getData('isLightningBullet')) {
      // Trigger chain lightning from this alien
      const allAliens = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
      this.createLightningChain(inv, allAliens, 0, 4); // Max 4 jumps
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
    (bullet as Phaser.GameObjects.GameObject).destroy();
    (barrier as Phaser.GameObjects.GameObject).destroy();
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
        bulletSprite.body.setVelocity(currentVelX, -Math.abs(currentVelY));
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
    // Create explosion at player position
    this.createExplosion(this.player.x, this.player.y);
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
    
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
    // Create explosion at player position
    this.createExplosion(this.player.x, this.player.y);
    
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  nextWave() {
    this.waveTransitionInProgress = true;
    this.wave++;
    this.waveText.setText(`Wave: ${this.wave}`);
    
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
      
      // Reset the wave transition flags
      this.waveTransitionInProgress = false;
      this.cutsceneActive = false; // Re-enable firing
      this.gameStarted = true; // Now allow win condition checks
    });
  }

  gameOver() {
    console.log('Game Over! Score:', this.score);
    // Fade out gameplay
    this.cameras.main.fade(500, 0, 0, 0);
    this.time.delayedCall(500, () => {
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
      this.time.delayedCall(2000, () => this.scene.start('Results', { score: this.score }));
    });
  }

  createExplosion(x: number, y: number) {
    const explosion = this.add.sprite(x, y, 'explosion_1');
    this.explosions.add(explosion);
    
    // Play explosion animation
    explosion.play('explosion_anim');
    
    // Remove explosion when animation completes
    explosion.on('animationcomplete', () => {
      explosion.destroy();
    });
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

  spawnUFO() {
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
    
    const ufo = this.physics.add.sprite(startX, height, 'ufo');
    this.ufos.add(ufo); // Add to group first
    
    ufo.setData('hasDroppedBomb', false);
    ufo.setScale(2); // Make it bigger and more visible
    ufo.setDepth(100); // Ensure it's on top
    // UFO sprite now has proper magenta body with green lights
    
    // Set velocity after adding to group and configuring sprite
    if (ufo.body) {
      ufo.body.setVelocityX(velocityX);
    } else {
      console.error('UFO has no physics body!');
    }
    
    
    // Schedule bomb drop at random point during flight
    const dropTime = 2000 + Math.random() * 3000; // 2-5 seconds after spawn
    this.time.delayedCall(dropTime, () => {
      if (ufo.active && !ufo.getData('hasDroppedBomb')) {
        this.dropUFOBomb(ufo.x, ufo.y);
        ufo.setData('hasDroppedBomb', true);
      }
    });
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

  hitUFO(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, ufo: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    
    const u = ufo as Phaser.Physics.Arcade.Sprite;
    
    // Big explosion for UFO
    this.createExplosion(u.x, u.y);
    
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

  playerHitByBomb(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bomb: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const b = bomb as Phaser.Physics.Arcade.Sprite;
    
    // Create shockwave explosion
    this.createShockwave(b.x, b.y);
    
    (bomb as Phaser.GameObjects.GameObject).destroy();
    
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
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
    
    // Create shockwave that destroys multiple barrier blocks
    this.createShockwave(b.x, b.y);
    this.destroyBarriersInRadius(b.x, b.y, 50);
    
    (bomb as Phaser.GameObjects.GameObject).destroy();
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
          d.body.setVelocityY(0);
          d.body.setImmovable(true);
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

    // Choose delivery method based on rarity
    if (rarity === 'rare' || rarity === 'legendary') {
      console.log('🌌 Spawning meteor drop');
      this.spawnMeteorDrop(x, y, rarity);
    } else {
      console.log('🛩️ Spawning supply plane drop');
      this.spawnSupplyPlaneDrop(x, y, rarity);
    }
  }

  spawnSupplyPlaneDrop(targetX: number, _targetY: number, rarity: string) {
    console.log(`Spawning supply plane for ${rarity} weapon, target: ${targetX}`);
    
    // Spawn plane off-screen left
    const plane = this.physics.add.sprite(-60, 50, 'supply_plane');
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
    
    // Create weapon crate with physics - much simpler approach
    const crateTexture = `weapon_crate_${rarity}`;
    const crate = this.physics.add.sprite(x, y, crateTexture);
    this.weaponDrops.add(crate);
    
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
    
    // Create parachute that follows crate (visual only)
    const parachute = this.add.sprite(x, y - 20, 'parachute'); // Closer gap (was -30)
    parachute.setScale(1.2); // Make it slightly bigger and more visible
    parachute.setAlpha(0.9); // Slightly transparent
    this.parachutes.add(parachute);
    
    // Store reference to parachute on the crate for cleanup
    crate.setData('parachute', parachute);
    crate.setData('parachuteTimer', null); // Will store timer reference
    
    console.log(`Created parachute at ${x}, ${y - 20} for crate`);
    
    // Update parachute to follow crate
    const parachuteTimer = this.time.addEvent({
      delay: 50, // Update every 50ms
      callback: () => {
        if (crate.active && parachute.active) {
          parachute.x = crate.x;
          parachute.y = crate.y - 20; // Closer gap (was -35)
          
          // Only remove parachute when crate has REALLY landed (very low velocity)
          if (Math.abs(crate.body.velocity.y) < 2) {
            console.log(`Parachute removed - crate fully landed with velocity: ${crate.body.velocity.y}`);
            // Fade out parachute instead of instant destroy
            this.tweens.add({
              targets: parachute,
              alpha: 0,
              duration: 500,
              onComplete: () => {
                parachute.destroy();
                parachuteTimer.destroy();
              }
            });
          }
        } else {
          parachuteTimer.destroy();
        }
      },
      loop: true
    });
    
    // Store timer reference for cleanup
    crate.setData('parachuteTimer', parachuteTimer);

    console.log(`Created falling ${crateTexture} crate with parachute at ${x}, ${y}`);
  }

  spawnMeteorDrop(targetX: number, targetY: number, rarity: string) {
    console.log(`Spawning meteor for ${rarity} weapon, target: ${targetX}, ${targetY}`);
    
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
    const crateTexture = `weapon_crate_${rarity}`;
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

  collectWeaponDrop(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, weaponDrop: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const drop = weaponDrop as Phaser.Physics.Arcade.Sprite;
    const weaponDef = drop.getData('weaponType') as WeaponDefinition;
    const rarity = drop.getData('rarity');
    
    console.log(`🎁 WEAPON COLLECTED! ${rarity} weapon: ${weaponDef?.name || 'Unknown'} at position ${drop.x}, ${drop.y}`);
    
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
      `${rarity.toUpperCase()} WEAPON!\n${weaponDef.name.toUpperCase()}`, {
      fontSize: '24px',
      color: this.getWeaponColor(rarity),
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5);

    // Glow effect is now handled by individual weapon activation methods

    // Fade out message
    this.tweens.add({
      targets: message,
      alpha: 0,
      y: message.y - 50,
      duration: 2000,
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
    const utilityWeapons = []; // Empty now - moved timeFreeze and barrierRegen to secondary
    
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
    }
    
    // Create glow for shield (different offset)
    this.createWeaponGlow(weaponDef.barColor, weaponDef.duration, 'shield');
    
    // Set timer to clear shield
    this.shieldTimer = this.time.delayedCall(weaponDef.duration, () => {
      this.activeShield = null;
      this.player.setAlpha(1);
      this.player.clearTint();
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
  private BAR_WIDTH = 160;
  private BAR_HEIGHT = 12;

  createWeaponUI() {
    const dimensions = getGameDimensions();
    

    const BAR_Y = dimensions.height - 40;
    
    // Positioning constants
    const PRIMARY_LABEL_X = dimensions.width - 500;
    const PRIMARY_BAR_X = dimensions.width - this.PRIMARY_BAR_X;
    const SECONDARY_LABEL_X = dimensions.width - 262;
    const SECONDARY_BAR_X = dimensions.width - 180;
    
    // Primary weapon label (not stored as we don't update it)
    this.add.text(PRIMARY_LABEL_X, BAR_Y - 2, 'PRIMARY:', {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1000);
    
    this.primaryWeaponText = this.add.text(PRIMARY_BAR_X + 5, BAR_Y - 1, 'NORMAL', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1001);
    
    this.primaryWeaponBarBg = this.add.graphics();
      this.primaryWeaponBarBg.fillStyle(0x333333, 1);
      this.primaryWeaponBarBg.fillRect(PRIMARY_BAR_X, BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.primaryWeaponBarBg.lineStyle(2, 0x666666, 1);
    this.primaryWeaponBarBg.strokeRect(PRIMARY_BAR_X, BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.primaryWeaponBarBg.setDepth(999);
    
    this.primaryWeaponBarFill = this.add.graphics();
    this.primaryWeaponBarFill.setDepth(999);
    
    // Secondary weapon label (not stored as we don't update it)
    this.add.text(SECONDARY_LABEL_X, BAR_Y - 2, 'SECONDARY:', {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1000);
    
    this.secondaryWeaponText = this.add.text(SECONDARY_BAR_X + 5, BAR_Y -1, 'NONE', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setDepth(1001);
    
    this.secondaryWeaponBarBg = this.add.graphics();
    this.secondaryWeaponBarBg.fillStyle(0x333333, 1);
    this.secondaryWeaponBarBg.fillRect(SECONDARY_BAR_X, BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.secondaryWeaponBarBg.lineStyle(2, 0x666666, 1);
    this.secondaryWeaponBarBg.strokeRect(SECONDARY_BAR_X, BAR_Y, this.BAR_WIDTH, this.BAR_HEIGHT);
    this.secondaryWeaponBarBg.setDepth(999);
    
    this.secondaryWeaponBarFill = this.add.graphics();
    this.secondaryWeaponBarFill.setDepth(999);

        // Label
        this.add.text(dimensions.width - 85, BAR_Y - 20, 'WEAPONS', {
          fontSize: '16px',
          color: '#ffffff',
          fontFamily: 'monospace'
        });
  }

  updateWeaponUI() {
    if (!this.primaryWeaponBarFill || !this.primaryWeaponText) return;
    if (!this.secondaryWeaponBarFill || !this.secondaryWeaponText) return;
    
    const dimensions = getGameDimensions();
    
    // Bar sizing constants (same as createWeaponUI)
    const BAR_HEIGHT = this.BAR_HEIGHT;
    const BAR_WIDTH = this.BAR_WIDTH;
    const BAR_Y = dimensions.height - 40;
    
    // Positioning constants
    const PRIMARY_BAR_X = dimensions.width - this.PRIMARY_BAR_X;
    const SECONDARY_BAR_X = dimensions.width - 180;
    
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
        this.primaryWeaponBarFill.fillRect(PRIMARY_BAR_X, BAR_Y, BAR_WIDTH * progress, BAR_HEIGHT);
      }
    } else {
      // Normal weapon - show as grey
      this.primaryWeaponText?.setText('NORMAL');
      this.primaryWeaponText?.setColor('#ffffff'); // White for normal weapon
      this.primaryWeaponBarFill.fillStyle(0x666666, 0.5);
      this.primaryWeaponBarFill.fillRect(PRIMARY_BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT);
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
        this.secondaryWeaponBarFill.fillRect(x, BAR_Y, chunkWidth - 2, BAR_HEIGHT);
      }
    } else {
      // No secondary weapon or shield
      this.secondaryWeaponText?.setText('NONE');
      this.secondaryWeaponText?.setColor('#ffffff'); // White for no weapon
      this.secondaryWeaponBarFill.fillStyle(0x333333, 0.5);
      this.secondaryWeaponBarFill.fillRect(SECONDARY_BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT);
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

    this.devWeaponUI?.setText(
      `DEV PRIMARY: ${primary} (Q/E to cycle, 1 to equip)\n` +
      `DEV SECONDARY: ${secondary} (Z/C to cycle, 2 to equip)\n` +
      `DEV SHIELD: ${shield} (A/D to cycle, 3 to equip)\n` +
      `Use X to trigger secondary weapons after equipping`
    );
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
    // Teleport Strike: Instantly hit the nearest enemy
    const allAliens = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
    const activeAliens = allAliens.filter(alien => alien.active);
    
    if (activeAliens.length === 0) return;
    
    // Find nearest alien to player
    let nearestAlien = activeAliens[0];
    let nearestDistance = Phaser.Math.Distance.Between(this.player.x, this.player.y, nearestAlien.x, nearestAlien.y);
    
    activeAliens.forEach(alien => {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, alien.x, alien.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestAlien = alien;
      }
    });
    
    // Create teleport effect
    this.createExplosion(nearestAlien.x, nearestAlien.y);
    
    // Damage the alien
    const points = nearestAlien.getData('points') || 10;
    this.score += points * 2; // Double points for teleport strike
    this.scoreText.setText(`Score: ${this.score}`);
    nearestAlien.destroy();
    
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
    
    // Freeze all aliens and store their physics state
    this.invaders.children.entries.forEach((invader) => {
      const alien = invader as Phaser.Physics.Arcade.Sprite;
      if (alien.body) {
        alien.setData('originalVelocityX', alien.body.velocity.x);
        alien.setData('originalVelocityY', alien.body.velocity.y);
        alien.setData('originalAccelerationX', alien.body.acceleration?.x || 0);
        alien.setData('originalAccelerationY', alien.body.acceleration?.y || 0);
        alien.body.setVelocity(0, 0);
        alien.body.setAcceleration(0, 0);
      }
      alien.setTint(0x88ccff); // Blue tint to show frozen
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
    this.time.delayedCall(3000, () => {
      this.timeFreezeActive = false;
      
      this.invaders.children.entries.forEach((invader) => {
        const alien = invader as Phaser.Physics.Arcade.Sprite;
        if (alien.active && alien.body) {
          const origX = alien.getData('originalVelocityX') || 0;
          const origY = alien.getData('originalVelocityY') || 0;
          const origAccelX = alien.getData('originalAccelerationX') || 0;
          const origAccelY = alien.getData('originalAccelerationY') || 0;
          alien.body.setVelocity(origX, origY);
          alien.body.setAcceleration(origAccelX, origAccelY);
          alien.clearTint();
        }
      });
      
      this.alienBullets.children.entries.forEach((bullet) => {
        const b = bullet as Phaser.Physics.Arcade.Sprite;
        if (b.active && b.body) {
          const origX = b.getData('originalVelocityX') || 0;
          const origY = b.getData('originalVelocityY') || 0;
          b.body.setVelocity(origX, origY);
          b.clearTint();
        }
      });
      
      console.log('⏰ Time Freeze ended - enemies unfrozen');
    });
  }

  regenerateBarriers() {
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierWidth = 80;
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 200;

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing));
      
      // Create barrier blocks in a classic arch shape
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 10; col++) {
          // Skip blocks to create arch shape
          if (row >= 5 && col >= 3 && col <= 6) continue; // Bottom arch opening
          if (row >= 6 && col >= 2 && col <= 7) continue; // Wider opening
          
          const blockX = barrierX + (col * 8);
          const blockY = barrierY + (row * 8);
          
          // Check if block already exists at this position
          let blockExists = false;
          this.barriers.children.entries.forEach((barrier) => {
            const b = barrier as Phaser.Physics.Arcade.Sprite;
            if (Math.abs(b.x - blockX) < 4 && Math.abs(b.y - blockY) < 4) {
              blockExists = true;
            }
          });
          
          if (!blockExists) {
            const block = this.physics.add.sprite(blockX, blockY, 'barrier_block');
            block.body.setImmovable(true);
            this.barriers.add(block);
          }
        }
      }
    }
  }
}
